import { httpError } from '../httpError';
import { log } from '../log';
import type { ScopeGate } from '../llm/scopeGate';
import type { ChatRepository } from '../ports/chatRepository';
import type {
  ChatSession,
  LLMProvider,
  StoredMessage,
  TurnStatus,
  VisitorFootprint,
} from './chatTypes';
import { buildRefusal } from './refusal';
import { CodeFenceFilter } from './streamFilter';

const EXCHANGES_IN_CONTEXT = 10;
export const HISTORY_MESSAGE_LIMIT = EXCHANGES_IN_CONTEXT * 2;
const TITLE_LENGTH = 27;
const SCOPE_GATE_MODEL = 'scope-gate';

export interface ChatRequest {
  visitor: VisitorFootprint;
  sessionId: string;
  message: string;
  model: string;
}

export interface TurnSink {
  text(chunk: string): void | Promise<void>;
  replace(text: string): void | Promise<void>;
}

export interface TurnResult {
  reply: string;
  modelUsed: string;
  status: TurnStatus;
}

interface TurnOutcome {
  answer: string;
  status: TurnStatus;
  modelUsed: string;
  error: string | null;
  startedAt: number;
}

const silentSink: TurnSink = {
  text: () => undefined,
  replace: () => undefined,
};

const toTitle = (message: string): string =>
  message.length > TITLE_LENGTH ? `${message.slice(0, TITLE_LENGTH)}...` : message;

export class ChatService {
  constructor(
    private readonly repository: ChatRepository,
    private readonly llmProvider: LLMProvider,
    private readonly scopeGate: ScopeGate
  ) {}

  async createSession(
    visitor: VisitorFootprint,
    model: string,
    title: string
  ): Promise<ChatSession> {
    await this.repository.rememberVisitor(visitor);
    return this.repository.createSession({
      id: crypto.randomUUID(),
      title,
      model,
      visitorToken: visitor.token,
      ipHash: visitor.ipHash,
    });
  }

  async listSessions(visitorToken: string): Promise<ChatSession[]> {
    return this.repository.listSessions(visitorToken);
  }

  async getHistory(visitorToken: string, sessionId: string): Promise<StoredMessage[]> {
    await this.requireOwnedSession(visitorToken, sessionId);
    return this.repository.getConversation(sessionId, HISTORY_MESSAGE_LIMIT);
  }

  async processMessage(request: ChatRequest): Promise<{ reply: string; modelUsed: string }> {
    const { reply, modelUsed } = await this.processMessageStream(request, silentSink);
    return { reply, modelUsed };
  }

  async processMessageStream(
    request: ChatRequest,
    sink: TurnSink,
    signal?: AbortSignal
  ): Promise<TurnResult> {
    const session = await this.requireOwnedSession(request.visitor.token, request.sessionId);
    const startedAt = Date.now();

    if (!(await this.scopeGate.isInScope(request.message))) {
      return this.answerWithRefusal(request, session, SCOPE_GATE_MODEL, startedAt, sink);
    }

    const context = await this.repository.getModelContext(request.sessionId, HISTORY_MESSAGE_LIMIT);
    const filter = new CodeFenceFilter();
    let answer = '';
    let modelUsed = request.model;

    try {
      const stream = await this.llmProvider.chatStream(
        request.message,
        context,
        request.model,
        signal
      );
      modelUsed = stream.modelUsed;

      for await (const delta of stream.text) {
        const accepted = filter.feed(delta);
        if (accepted.text) {
          answer += accepted.text;
          await sink.text(accepted.text);
        }
        if (accepted.refused) {
          return this.answerWithRefusal(request, session, modelUsed, startedAt, sink);
        }
      }

      const tail = filter.finish();
      if (tail.text) {
        answer += tail.text;
        await sink.text(tail.text);
      }
      if (tail.refused) {
        return this.answerWithRefusal(request, session, modelUsed, startedAt, sink);
      }

      await this.recordWithoutFailingReply(request, session, {
        answer,
        status: 'ok',
        modelUsed,
        error: null,
        startedAt,
      });
      return { reply: answer, modelUsed, status: 'ok' };
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      await this.recordWithoutFailingReply(request, session, {
        answer: answer || reason,
        status: 'error',
        modelUsed,
        error: reason,
        startedAt,
      });
      throw error;
    }
  }

  private async answerWithRefusal(
    request: ChatRequest,
    session: ChatSession,
    usedModel: string,
    startedAt: number,
    sink: TurnSink
  ): Promise<TurnResult> {
    const reply = buildRefusal(request.message);
    await sink.replace(reply);
    await this.recordWithoutFailingReply(request, session, {
      answer: reply,
      status: 'refused',
      modelUsed: usedModel,
      error: null,
      startedAt,
    });
    return { reply, modelUsed: usedModel, status: 'refused' };
  }

  private async requireOwnedSession(visitorToken: string, sessionId: string): Promise<ChatSession> {
    const session = await this.repository.findSession(sessionId, visitorToken);
    if (!session) {
      throw httpError(404, 'SESSION_NOT_FOUND', 'Chat session not found');
    }
    return session;
  }

  private async recordWithoutFailingReply(
    request: ChatRequest,
    session: ChatSession,
    outcome: TurnOutcome
  ): Promise<void> {
    try {
      await this.repository.rememberVisitor(request.visitor);
      await this.repository.recordTurn({
        sessionId: request.sessionId,
        question: request.message,
        answer: outcome.answer,
        status: outcome.status,
        model: request.model,
        modelUsed: outcome.modelUsed,
        error: outcome.error,
        latencyMs: Date.now() - outcome.startedAt,
      });

      const isFirstTurn = session.message_count === 0;
      if (isFirstTurn) {
        await this.repository.renameSession(request.sessionId, toTitle(request.message));
      }
    } catch (writeError) {
      log.error('chat.turn_not_recorded', writeError, { sessionId: request.sessionId });
    }
  }
}
