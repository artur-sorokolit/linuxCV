import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { chatSuggestions } from '../../shared/data/chatSuggestions';
import { hashIp } from '../src/ipHash';
import { request } from './request';

const MAIN_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free';
const GATE_MODEL = 'nvidia/nemotron-3-nano-30b-a3b:free';
const CHAT_LIMIT = 20;
const DAILY_MESSAGE_LIMIT = 100;
const FAKE_REPLY = 'Artur builds web apps with TypeScript.';

const catalog = {
  data: [
    {
      id: MAIN_MODEL,
      name: 'NVIDIA: Nemotron 3 Ultra (free)',
      context_length: 128000,
      pricing: { prompt: '0', completion: '0' },
      architecture: { output_modalities: ['text'] },
    },
    {
      id: 'paid/model',
      name: 'Paid: Model',
      context_length: 200000,
      pricing: { prompt: '0.001', completion: '0.002' },
      architecture: { output_modalities: ['text'] },
    },
  ],
};

const completion = (content: string) => ({ choices: [{ message: { content } }] });

const deltaFrame = (content: string) =>
  `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;

const completionStream = (content: string) =>
  new Response(`${deltaFrame(content)}data: [DONE]\n\n`, {
    headers: { 'content-type': 'text/event-stream' },
  });

const completionRequest = z.object({ model: z.string() });
const createdSession = z.object({ id: z.uuid() });

const requestedModel = (init?: RequestInit) =>
  completionRequest.parse(JSON.parse(String(init?.body))).model;

const fakeOpenRouter = (gateVerdict: 'ALLOW' | 'BLOCK' = 'ALLOW') =>
  vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith('/models')) {
        return Response.json(catalog);
      }
      return requestedModel(init) === GATE_MODEL
        ? Response.json(completion(gateVerdict))
        : completionStream(FAKE_REPLY);
    });

const sseEvents = (body: string) =>
  body
    .split('\n\n')
    .filter((frame) => frame.startsWith('event:'))
    .map((frame) => {
      const [eventLine, dataLine] = frame.split('\n');
      return {
        event: eventLine.replace('event: ', ''),
        data: JSON.parse(dataLine.replace('data: ', '')) as unknown,
      };
    });

const visitorHeaders = (visitor: string) => ({ 'x-visitor-id': visitor });

const sentEarlierToday = async (clientIp: string, messages: number) => {
  const key = await hashIp(env.IP_HASH_SALT, clientIp);
  const anHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  await env.DB.batch(
    Array.from({ length: messages }, () =>
      env.DB.prepare('INSERT INTO rate_events (bucket, key, created_at) VALUES (?, ?, ?)').bind(
        'chat-day',
        key,
        anHourAgo
      )
    )
  );
};

const startSession = async (visitor: string, clientIp: string, title?: string) => {
  const response = await request('/api/chat/sessions', {
    json: { model: MAIN_MODEL, title },
    clientIp,
    headers: visitorHeaders(visitor),
  });
  expect(response.status).toBe(201);
  return createdSession.parse(await response.json()).id;
};

describe('chat routes', () => {
  beforeEach(() => {
    fakeOpenRouter();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists only free text models', async () => {
    const response = await request('/api/chat/models');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      { id: MAIN_MODEL, name: 'Nemotron 3 Ultra', provider: 'nvidia', contextLength: 128000 },
    ]);
  });

  it('creates a session and remembers the visitor without a raw address', async () => {
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();

    const response = await request('/api/chat/sessions', {
      json: { model: MAIN_MODEL },
      clientIp,
      headers: {
        ...visitorHeaders(visitor),
        'cf-ipcountry': 'ua',
        'user-agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
      },
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      title: 'New Chat',
      model: MAIN_MODEL,
      message_count: 0,
    });
    const stored = await env.DB.prepare(
      'SELECT ip_hash, ua_browser, ua_os, is_bot, country FROM visitors WHERE token = ?'
    )
      .bind(visitor)
      .first();
    expect(stored).toEqual({
      ip_hash: expect.stringMatching(/^[0-9a-f]{16}$/),
      ua_browser: 'Chrome',
      ua_os: 'Linux',
      is_bot: 0,
      country: 'UA',
    });
  });

  it('answers a message and keeps the turn in the history', async () => {
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();
    const sessionId = await startSession(visitor, clientIp);

    const response = await request('/api/chat', {
      json: { message: 'What does Artur do?', sessionId, model: MAIN_MODEL },
      clientIp,
      headers: visitorHeaders(visitor),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ reply: FAKE_REPLY, modelUsed: MAIN_MODEL });
    const history = await request(`/api/chat/sessions/${sessionId}/history`, {
      headers: visitorHeaders(visitor),
    });
    expect(await history.json()).toEqual([
      { role: 'user', content: 'What does Artur do?', status: 'ok' },
      { role: 'assistant', content: FAKE_REPLY, status: 'ok' },
    ]);
  });

  it('lists only the visitor own sessions', async () => {
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();
    await startSession(visitor, clientIp, 'Mine');
    await startSession(crypto.randomUUID(), clientIp, 'Someone else');

    const response = await request('/api/chat/sessions', { headers: visitorHeaders(visitor) });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([expect.objectContaining({ title: 'Mine' })]);
  });

  it('keeps an SQL injection title as plain text and other sessions intact', async () => {
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();
    const attack = "x' OR '1'='1'; DELETE FROM chat_sessions;--";
    await startSession(visitor, clientIp, 'First');
    await startSession(visitor, clientIp, attack);

    const response = await request('/api/chat/sessions', { headers: visitorHeaders(visitor) });

    expect(await response.json()).toEqual([
      expect.objectContaining({ title: attack }),
      expect.objectContaining({ title: 'First' }),
    ]);
  });

  it('hides a session from another visitor', async () => {
    const clientIp = crypto.randomUUID();
    const sessionId = await startSession(crypto.randomUUID(), clientIp);

    const response = await request(`/api/chat/sessions/${sessionId}/history`, {
      headers: visitorHeaders(crypto.randomUUID()),
    });

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      success: false,
      error: { code: 'SESSION_NOT_FOUND' },
    });
  });

  it('rejects a history request with a malformed session id', async () => {
    const response = await request('/api/chat/sessions/not-a-uuid/history', {
      headers: visitorHeaders(crypto.randomUUID()),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('validates the body before it checks the visitor header', async () => {
    const missingVisitor = await request('/api/chat/sessions', { json: { model: MAIN_MODEL } });
    const badBody = await request('/api/chat/sessions', {
      json: {},
      headers: visitorHeaders(crypto.randomUUID()),
    });

    expect(await missingVisitor.json()).toMatchObject({
      error: { code: 'VISITOR_ID_REQUIRED' },
    });
    expect(await badBody.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('allows exactly the chat budget per address, even in parallel', async () => {
    const clientIp = crypto.randomUUID();
    const visitor = crypto.randomUUID();
    const sessionId = await startSession(visitor, clientIp);

    const statuses = await Promise.all(
      Array.from({ length: CHAT_LIMIT + 5 }, () =>
        request('/api/chat/sessions', {
          json: { model: MAIN_MODEL },
          clientIp,
          headers: visitorHeaders(visitor),
        }).then((response) => response.status)
      )
    );

    expect(statuses.filter((status) => status === 201)).toHaveLength(CHAT_LIMIT - 1);
    expect(statuses.filter((status) => status === 429)).toHaveLength(6);
    const blocked = await request('/api/chat', {
      json: { message: 'hi', sessionId, model: MAIN_MODEL },
      clientIp,
      headers: visitorHeaders(visitor),
    });
    expect(await blocked.json()).toEqual({
      success: false,
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many messages. Please wait a moment before sending another.',
      },
    });
  });
});

describe('chat streaming route', () => {
  beforeEach(() => {
    fakeOpenRouter();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends the answer as it arrives and closes with a done event', async () => {
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();
    const sessionId = await startSession(visitor, clientIp);

    const response = await request('/api/chat/stream', {
      json: { message: 'What does Artur do?', sessionId, model: MAIN_MODEL },
      clientIp,
      headers: visitorHeaders(visitor),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/event-stream');
    expect(sseEvents(await response.text())).toEqual([
      { event: 'delta', data: { text: FAKE_REPLY } },
      { event: 'done', data: { status: 'ok', modelUsed: MAIN_MODEL } },
    ]);
  });

  it('allows a hundred messages a day from one address, then asks to come back tomorrow', async () => {
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();
    const sessionId = await startSession(visitor, clientIp);
    await sentEarlierToday(clientIp, DAILY_MESSAGE_LIMIT - 1);
    const send = () =>
      request('/api/chat/stream', {
        json: { message: 'What does Artur do?', sessionId, model: MAIN_MODEL },
        clientIp,
        headers: visitorHeaders(visitor),
      });

    const last = sseEvents(await (await send()).text());
    const blocked = sseEvents(await (await send()).text());

    expect(last.map((event) => event.event)).toEqual(['delta', 'done']);
    expect(blocked).toEqual([
      {
        event: 'error',
        data: {
          code: 'DAILY_LIMIT',
          message: 'You have reached the daily message limit. Please come back tomorrow.',
        },
      },
    ]);
  });

  it('still answers a cached suggestion after the daily limit is spent', async () => {
    const clientIp = crypto.randomUUID();
    const suggestion = chatSuggestions.en[1] ?? '';
    const askInNewSession = async () => {
      const visitor = crypto.randomUUID();
      const sessionId = await startSession(visitor, clientIp);
      const response = await request('/api/chat/stream', {
        json: { message: suggestion, sessionId, model: MAIN_MODEL },
        clientIp,
        headers: visitorHeaders(visitor),
      });
      return sseEvents(await response.text());
    };
    await askInNewSession();
    await sentEarlierToday(clientIp, DAILY_MESSAGE_LIMIT);

    expect(await askInNewSession()).toEqual([
      { event: 'delta', data: { text: FAKE_REPLY } },
      { event: 'done', data: { status: 'ok', modelUsed: MAIN_MODEL } },
    ]);
  });

  it('does not count new conversations toward the daily message limit', async () => {
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();
    await sentEarlierToday(clientIp, DAILY_MESSAGE_LIMIT);

    const response = await request('/api/chat/sessions', {
      json: { model: MAIN_MODEL },
      clientIp,
      headers: visitorHeaders(visitor),
    });

    expect(response.status).toBe(201);
  });

  it('answers a suggestion from the cache the second time without asking the model', async () => {
    const clientIp = crypto.randomUUID();
    const suggestion = chatSuggestions.en[0] ?? '';
    const askInNewSession = async () => {
      const visitor = crypto.randomUUID();
      const sessionId = await startSession(visitor, clientIp);
      const response = await request('/api/chat/stream', {
        json: { message: suggestion, sessionId, model: MAIN_MODEL },
        clientIp,
        headers: visitorHeaders(visitor),
      });
      return sseEvents(await response.text());
    };
    const modelCalls = () =>
      vi
        .mocked(globalThis.fetch)
        .mock.calls.filter(([input]) => String(input).endsWith('/chat/completions')).length;

    const first = await askInNewSession();
    const callsAfterFirst = modelCalls();
    const second = await askInNewSession();

    expect(second).toEqual(first);
    expect(second).toEqual([
      { event: 'delta', data: { text: FAKE_REPLY } },
      { event: 'done', data: { status: 'ok', modelUsed: MAIN_MODEL } },
    ]);
    expect(callsAfterFirst).toBeGreaterThan(0);
    expect(modelCalls()).toBe(callsAfterFirst);
  });

  it('keeps the streamed turn in the history', async () => {
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();
    const sessionId = await startSession(visitor, clientIp);

    const streamed = await request('/api/chat/stream', {
      json: { message: 'What does Artur do?', sessionId, model: MAIN_MODEL },
      clientIp,
      headers: visitorHeaders(visitor),
    });
    await streamed.text();

    const history = await request(`/api/chat/sessions/${sessionId}/history`, {
      headers: visitorHeaders(visitor),
    });
    expect(await history.json()).toEqual([
      { role: 'user', content: 'What does Artur do?', status: 'ok' },
      { role: 'assistant', content: FAKE_REPLY, status: 'ok' },
    ]);
  });

  it('replaces the live answer with a refusal for an off-topic question', async () => {
    fakeOpenRouter('BLOCK');
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();
    const sessionId = await startSession(visitor, clientIp);

    const response = await request('/api/chat/stream', {
      json: { message: 'Give me a borscht recipe', sessionId, model: MAIN_MODEL },
      clientIp,
      headers: visitorHeaders(visitor),
    });

    const events = sseEvents(await response.text());
    expect(events.map((event) => event.event)).toEqual(['replace', 'done']);
    expect(events[0]?.data).toMatchObject({ text: expect.stringMatching(/portfolio assistant/i) });
    expect(events[1]?.data).toMatchObject({ status: 'refused' });
  });

  it('reports a model failure inside the stream instead of a broken connection', async () => {
    vi.mocked(globalThis.fetch).mockImplementation(async (input: RequestInfo | URL) =>
      String(input).endsWith('/models')
        ? Response.json(catalog)
        : new Response('upstream is down', { status: 503 })
    );
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();
    const sessionId = await startSession(visitor, clientIp);

    const response = await request('/api/chat/stream', {
      json: { message: 'What does Artur do?', sessionId, model: MAIN_MODEL },
      clientIp,
      headers: visitorHeaders(visitor),
    });

    expect(sseEvents(await response.text())).toEqual([
      {
        event: 'error',
        data: { code: 'MODEL_ERROR', message: 'Internal Server Error' },
      },
    ]);
  });

  it('hides the session from another visitor', async () => {
    const clientIp = crypto.randomUUID();
    const sessionId = await startSession(crypto.randomUUID(), clientIp);

    const response = await request('/api/chat/stream', {
      json: { message: 'hi', sessionId, model: MAIN_MODEL },
      clientIp,
      headers: visitorHeaders(crypto.randomUUID()),
    });

    expect(sseEvents(await response.text())).toEqual([
      { event: 'error', data: { code: 'SESSION_NOT_FOUND', message: 'Chat session not found' } },
    ]);
  });
});

describe('chat scope gate', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('answers an off-topic question with a refusal and stores it as refused', async () => {
    fakeOpenRouter('BLOCK');
    const visitor = crypto.randomUUID();
    const clientIp = crypto.randomUUID();
    const sessionId = await startSession(visitor, clientIp);

    const response = await request('/api/chat', {
      json: { message: 'Give me a borscht recipe', sessionId, model: MAIN_MODEL },
      clientIp,
      headers: visitorHeaders(visitor),
    });

    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    expect(body).toMatchObject({ reply: expect.any(String) });
    const stored = await env.DB.prepare(
      "SELECT status FROM chat_messages WHERE session_id = ? AND role = 'assistant'"
    )
      .bind(sessionId)
      .first();
    expect(stored).toEqual({ status: 'refused' });
  });
});
