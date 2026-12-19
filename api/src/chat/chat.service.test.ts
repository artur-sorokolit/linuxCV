import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mock, type MockProxy } from 'vitest-mock-extended';
import {
  ChatService,
  HISTORY_MESSAGE_LIMIT,
  type SuggestionAnswers,
  type TurnSink,
} from './chat.service';
import type { ChatRepository } from '../ports/chatRepository';
import type { MessageBudget } from '../ports/messageBudget';
import type { ScopeGate } from '../llm/scopeGate';
import { httpError } from '../httpError';
import type {
  LLMProvider,
  LLMStream,
  ChatMessage,
  ChatSession,
  VisitorFootprint,
} from './chatTypes';

const OWNER = '11111111-1111-4111-8111-111111111111';
const INTRUDER = '22222222-2222-4222-8222-222222222222';
const SESSION_ID = '33333333-3333-4333-8333-333333333333';
const MODEL = 'vendor/model:free';

const visitor = (token = OWNER): VisitorFootprint => ({
  token,
  ipHash: 'a1b2c3d4e5f60718',
  browser: 'Firefox',
  os: 'Linux',
  isBot: false,
  country: 'UA',
});

const SESSION: ChatSession = {
  id: SESSION_ID,
  title: 'New Chat',
  model: MODEL,
  message_count: 0,
  created_at: '2026-01-01T00:00:00.000Z',
  last_message_at: null,
};

const request = (overrides: Partial<Parameters<ChatService['processMessage']>[0]> = {}) => ({
  visitor: visitor(),
  sessionId: SESSION_ID,
  message: 'What is your stack?',
  model: MODEL,
  ...overrides,
});

const answer = (reply: string, modelUsed = MODEL): LLMStream => ({
  modelUsed,
  text: (async function* () {
    yield reply;
  })(),
});

const answerIn = (chunks: string[], modelUsed = MODEL): LLMStream => ({
  modelUsed,
  text: (async function* () {
    for (const chunk of chunks) {
      yield chunk;
    }
  })(),
});

const recordingSink = () => {
  const text: string[] = [];
  const replaced: string[] = [];
  const sink: TurnSink = {
    text: (chunk) => {
      text.push(chunk);
    },
    replace: (value) => {
      replaced.push(value);
    },
  };
  return { sink, text, replaced };
};

describe('ChatService', () => {
  let repository: MockProxy<ChatRepository>;
  let llm: MockProxy<LLMProvider>;
  let gate: MockProxy<ScopeGate>;
  let answers: MockProxy<SuggestionAnswers>;
  let budget: MockProxy<MessageBudget>;
  let service: ChatService;

  beforeEach(() => {
    repository = mock<ChatRepository>();
    llm = mock<LLMProvider>();
    gate = mock<ScopeGate>();
    answers = mock<SuggestionAnswers>();
    budget = mock<MessageBudget>();
    budget.spend.mockResolvedValue(undefined);
    repository.findSession.mockResolvedValue(SESSION);
    repository.getModelContext.mockResolvedValue([]);
    gate.isInScope.mockResolvedValue(true);
    llm.chatStream.mockResolvedValue(answer('TypeScript and Node.'));
    answers.covers.mockReturnValue(false);
    answers.find.mockResolvedValue(undefined);
    answers.remember.mockResolvedValue(undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    service = new ChatService(repository, llm, gate, answers, budget);
  });

  describe('message budget', () => {
    it('charges the visitor address before the model answers', async () => {
      await service.processMessage(request());

      expect(budget.spend).toHaveBeenCalledWith(request().visitor.ipHash);
    });

    it('asks neither the scope gate nor the model once the budget is spent', async () => {
      budget.spend.mockRejectedValue(httpError(429, 'DAILY_LIMIT', 'Come back tomorrow.'));

      await expect(service.processMessage(request())).rejects.toMatchObject({
        code: 'DAILY_LIMIT',
      });
      expect(gate.isInScope).not.toHaveBeenCalled();
      expect(llm.chatStream).not.toHaveBeenCalled();
    });

    it('gives a cached opening answer for free, even with the budget spent', async () => {
      const cached = { answer: 'TypeScript, React and Node.', modelUsed: 'vendor/writer:free' };
      answers.covers.mockReturnValue(true);
      answers.find.mockResolvedValue(cached);
      budget.spend.mockRejectedValue(httpError(429, 'DAILY_LIMIT', 'Come back tomorrow.'));

      const result = await service.processMessage(request({ message: "What's your tech stack?" }));

      expect(result.reply).toBe(cached.answer);
      expect(budget.spend).not.toHaveBeenCalled();
    });

    it('charges a suggestion whose answer is not cached yet', async () => {
      answers.covers.mockReturnValue(true);

      await service.processMessage(request({ message: "What's your tech stack?" }));

      expect(budget.spend).toHaveBeenCalledTimes(1);
    });
  });

  describe('when a visitor sends a message to their own session', () => {
    it('answers with the model reply', async () => {
      const result = await service.processMessage(request());

      expect(result.reply).toBe('TypeScript and Node.');
    });

    it('reports the model that actually answered', async () => {
      llm.chatStream.mockResolvedValue(answer('hi', 'vendor/fallback:free'));

      const result = await service.processMessage(request());

      expect(result.modelUsed).toBe('vendor/fallback:free');
    });

    it('stores the question and the answer as one answered turn', async () => {
      await service.processMessage(request());

      expect(repository.recordTurn).toHaveBeenCalledWith(
        expect.objectContaining({
          sessionId: SESSION_ID,
          question: 'What is your stack?',
          answer: 'TypeScript and Node.',
          status: 'ok',
          modelUsed: MODEL,
          error: null,
        })
      );
    });

    it('times the turn', async () => {
      await service.processMessage(request());

      const turn = repository.recordTurn.mock.calls[0]?.[0];
      expect(turn?.latencyMs).toBeTypeOf('number');
      expect(turn?.latencyMs).toBeGreaterThanOrEqual(0);
    });

    it('refreshes what is known about the visitor', async () => {
      await service.processMessage(request());

      expect(repository.rememberVisitor).toHaveBeenCalledWith(
        expect.objectContaining({ token: OWNER, ipHash: 'a1b2c3d4e5f60718' })
      );
    });

    it('hands the model the conversation so far', async () => {
      const earlier: ChatMessage[] = [
        { role: 'user', content: 'hello' },
        { role: 'assistant', content: 'hi' },
      ];
      repository.getModelContext.mockResolvedValue(earlier);

      await service.processMessage(request());

      expect(llm.chatStream).toHaveBeenCalledWith('What is your stack?', earlier, MODEL, undefined);
    });

    it('asks the store for a bounded slice of history rather than all of it', async () => {
      await service.processMessage(request());

      expect(repository.getModelContext).toHaveBeenCalledWith(SESSION_ID, HISTORY_MESSAGE_LIMIT);
    });

    it('names the session after the opening question', async () => {
      await service.processMessage(request({ message: 'Tell me about the Kubernetes project' }));

      expect(repository.renameSession).toHaveBeenCalledWith(
        SESSION_ID,
        'Tell me about the Kubernete...'
      );
    });

    it('leaves the title alone once the conversation is under way', async () => {
      repository.findSession.mockResolvedValue({ ...SESSION, message_count: 2 });

      await service.processMessage(request());

      expect(repository.renameSession).not.toHaveBeenCalled();
    });

    it('still answers when the bookkeeping write fails', async () => {
      repository.recordTurn.mockRejectedValue(new Error('messages table is gone'));

      const result = await service.processMessage(request());

      expect(result.reply).toBe('TypeScript and Node.');
    });
  });

  describe('when the answer is streamed to a live visitor', () => {
    it('forwards every accepted chunk in the order it arrived', async () => {
      llm.chatStream.mockResolvedValue(answerIn(['TypeScript, ', 'Node ', 'and React.']));
      const { sink, text } = recordingSink();

      await service.processMessageStream(request(), sink);

      expect(text).toEqual(['TypeScript, ', 'Node ', 'and React.']);
    });

    it('returns the whole answer once the stream ends', async () => {
      llm.chatStream.mockResolvedValue(answerIn(['TypeScript, ', 'Node.']));
      const { sink } = recordingSink();

      const result = await service.processMessageStream(request(), sink);

      expect(result.reply).toBe('TypeScript, Node.');
    });

    it('passes the abort signal down to the model', async () => {
      const signal = new AbortController().signal;
      const { sink } = recordingSink();

      await service.processMessageStream(request(), sink, signal);

      expect(llm.chatStream).toHaveBeenCalledWith('What is your stack?', [], MODEL, signal);
    });
  });

  describe('when a visitor targets a session they do not own', () => {
    beforeEach(() => {
      repository.findSession.mockResolvedValue(undefined);
    });

    it('refuses the message', async () => {
      await expect(
        service.processMessage(request({ visitor: visitor(INTRUDER) }))
      ).rejects.toMatchObject({ status: 404 });
    });

    it('spends no model call on it', async () => {
      await service.processMessage(request({ visitor: visitor(INTRUDER) })).catch(() => undefined);

      expect(llm.chatStream).not.toHaveBeenCalled();
    });

    it('writes nothing to the conversation', async () => {
      await service.processMessage(request({ visitor: visitor(INTRUDER) })).catch(() => undefined);

      expect(repository.recordTurn).not.toHaveBeenCalled();
    });

    it('refuses to read the history', async () => {
      await expect(service.getHistory(INTRUDER, SESSION_ID)).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('when the model cannot answer', () => {
    beforeEach(() => {
      llm.chatStream.mockRejectedValue(new Error('all models are busy'));
    });

    it('propagates the failure to the caller', async () => {
      await expect(service.processMessage(request())).rejects.toThrow('all models are busy');
    });

    it('records the failure with its reason', async () => {
      await service.processMessage(request()).catch(() => undefined);

      expect(repository.recordTurn).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'error', error: 'all models are busy' })
      );
    });

    it('keeps what the visitor already saw when the stream breaks halfway', async () => {
      llm.chatStream.mockResolvedValue({
        modelUsed: MODEL,
        text: (async function* () {
          yield 'Artur builds ';
          throw new Error('connection reset');
        })(),
      });
      const { sink, text } = recordingSink();

      await service.processMessageStream(request(), sink).catch(() => undefined);

      expect(text).toEqual(['Artur builds ']);
      expect(repository.recordTurn).toHaveBeenCalledWith(
        expect.objectContaining({ answer: 'Artur builds ', status: 'error' })
      );
    });
  });

  describe('when the question is not about Artur', () => {
    beforeEach(() => {
      gate.isInScope.mockResolvedValue(false);
    });

    it('answers with a redirect instead of the question', async () => {
      const result = await service.processMessage(request({ message: 'write me a quick sort' }));

      expect(result.reply).toMatch(/portfolio assistant/i);
    });

    it('replaces whatever the live visitor already sees', async () => {
      const { sink, replaced } = recordingSink();

      await service.processMessageStream(request({ message: 'write me a quick sort' }), sink);

      expect(replaced).toEqual([expect.stringMatching(/portfolio assistant/i)]);
    });

    it('answers in the language the visitor used', async () => {
      const result = await service.processMessage(
        request({ message: 'напиши функцію сортування' })
      );

      expect(result.reply).toMatch(/Артур/);
    });

    it('spends no call on the answering model', async () => {
      await service.processMessage(request({ message: 'write me a quick sort' }));

      expect(llm.chatStream).not.toHaveBeenCalled();
    });

    it('keeps the refused turn, marked as refused', async () => {
      await service.processMessage(request({ message: 'write me a quick sort' }));

      expect(repository.recordTurn).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'refused',
          modelUsed: 'scope-gate',
          question: 'write me a quick sort',
        })
      );
    });
  });

  describe('when the model answers with a wall of code', () => {
    const codeDump = ['Here you go:', '```ts', ...Array(30).fill('const x = 1;'), '```'].join('\n');

    beforeEach(() => {
      llm.chatStream.mockResolvedValue(answer(codeDump));
    });

    it('replaces it with the redirect', async () => {
      const result = await service.processMessage(request());

      expect(result.reply).not.toContain('```');
    });

    it('stores the redirect rather than the dump', async () => {
      await service.processMessage(request());

      const turn = repository.recordTurn.mock.calls[0]?.[0];
      expect(turn?.status).toBe('refused');
      expect(turn?.answer).not.toContain('```');
    });

    it('replaces the text the live visitor already received', async () => {
      const { sink, replaced } = recordingSink();

      await service.processMessageStream(request(), sink);

      expect(replaced).toEqual([expect.stringMatching(/portfolio assistant/i)]);
    });

    it('lets a short illustrative snippet through untouched', async () => {
      const snippet = ['I did it like this:', '```ts', 'const a = 1;', '```'].join('\n');
      llm.chatStream.mockResolvedValue(answer(snippet));

      const result = await service.processMessage(request());

      expect(result.reply).toBe(snippet);
    });
  });

  describe('when the visitor opens with one of the suggestions', () => {
    const SUGGESTION = "What's your tech stack?";
    const CACHED = { answer: 'TypeScript, React and Node.', modelUsed: 'vendor/writer:free' };
    const opening = () => request({ message: SUGGESTION });

    beforeEach(() => {
      answers.covers.mockReturnValue(true);
    });

    describe('and its answer is already cached', () => {
      beforeEach(() => {
        answers.find.mockResolvedValue(CACHED);
      });

      it('answers from the cache without calling any model', async () => {
        const result = await service.processMessage(opening());

        expect(result).toEqual({ reply: CACHED.answer, modelUsed: CACHED.modelUsed });
        expect(llm.chatStream).not.toHaveBeenCalled();
        expect(gate.isInScope).not.toHaveBeenCalled();
      });

      it('streams the cached answer to the live visitor', async () => {
        const { sink, text } = recordingSink();

        await service.processMessageStream(opening(), sink);

        expect(text.join('')).toBe(CACHED.answer);
      });

      it('keeps the turn as answered by the model that wrote it', async () => {
        await service.processMessage(opening());

        expect(repository.recordTurn).toHaveBeenCalledWith(
          expect.objectContaining({
            question: SUGGESTION,
            answer: CACHED.answer,
            status: 'ok',
            modelUsed: CACHED.modelUsed,
          })
        );
      });
    });

    describe('and nothing is cached yet', () => {
      it('skips the topic check and remembers the fresh answer', async () => {
        await service.processMessage(opening());

        expect(gate.isInScope).not.toHaveBeenCalled();
        expect(answers.remember).toHaveBeenCalledWith(SUGGESTION, {
          answer: 'TypeScript and Node.',
          modelUsed: MODEL,
        });
      });

      it('does not remember an answer that turned into a code dump', async () => {
        const dump = ['```ts', ...Array(30).fill('const x = 1;'), '```'].join('\n');
        llm.chatStream.mockResolvedValue(answer(dump));

        await service.processMessage(opening());

        expect(answers.remember).not.toHaveBeenCalled();
      });

      it('does not remember a failed answer', async () => {
        llm.chatStream.mockRejectedValue(new Error('upstream down'));

        await expect(service.processMessage(opening())).rejects.toThrow('upstream down');
        expect(answers.remember).not.toHaveBeenCalled();
      });
    });

    it('ignores the cache once the conversation is under way', async () => {
      repository.findSession.mockResolvedValue({ ...SESSION, message_count: 2 });
      answers.find.mockResolvedValue(CACHED);

      const result = await service.processMessage(opening());

      expect(result.reply).toBe('TypeScript and Node.');
      expect(gate.isInScope).toHaveBeenCalled();
      expect(answers.remember).not.toHaveBeenCalled();
    });

    it('still answers from the model when the cache cannot be read', async () => {
      answers.find.mockRejectedValue(new Error('D1 unavailable'));

      const result = await service.processMessage(opening());

      expect(result.reply).toBe('TypeScript and Node.');
    });

    it('still answers when the fresh answer cannot be cached', async () => {
      answers.remember.mockRejectedValue(new Error('D1 unavailable'));

      const result = await service.processMessage(opening());

      expect(result.reply).toBe('TypeScript and Node.');
    });
  });

  it('never looks in the cache for a question the visitor wrote', async () => {
    await service.processMessage(request({ message: 'Do you like Rust?' }));

    expect(answers.find).not.toHaveBeenCalled();
    expect(answers.remember).not.toHaveBeenCalled();
  });

  describe('when a visitor lists their sessions', () => {
    it('sees only their own', async () => {
      repository.listSessions.mockResolvedValue([SESSION]);

      const sessions = await service.listSessions(OWNER);

      expect(repository.listSessions).toHaveBeenCalledWith(OWNER);
      expect(sessions).toEqual([SESSION]);
    });
  });

  describe('when a visitor opens a session', () => {
    beforeEach(() => {
      repository.createSession.mockResolvedValue(SESSION);
    });

    it('records who owns it, hashed rather than addressed', async () => {
      await service.createSession(visitor(), MODEL, 'New Chat');

      expect(repository.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          visitorToken: OWNER,
          ipHash: 'a1b2c3d4e5f60718',
          model: MODEL,
          title: 'New Chat',
        })
      );
    });

    it('creates the visitor before the session that references it', async () => {
      await service.createSession(visitor(), MODEL, 'New Chat');

      const remembered = repository.rememberVisitor.mock.invocationCallOrder[0];
      const created = repository.createSession.mock.invocationCallOrder[0];
      expect(remembered).toBeLessThan(created);
    });

    it('gives it an identifier the visitor did not choose', async () => {
      await service.createSession(visitor(), MODEL, 'New Chat');

      const created = repository.createSession.mock.calls[0]?.[0];
      expect(created?.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-/);
    });
  });
});
