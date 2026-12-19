import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSession, streamMessage } from './chatApi';
import type { ChatStreamEvent } from './streamEvents';

const block = (event: string, data: unknown) =>
  `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

const sseResponse = (body: string) =>
  new Response(body, { headers: { 'content-type': 'text/event-stream' } });

const stream = (events: ChatStreamEvent[] = []) =>
  streamMessage('hi', 'session', 'model', new AbortController().signal, (event) =>
    events.push(event)
  );

const fakeStorage = () => {
  const stored = new Map<string, string>();
  return {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  };
};

describe('chat requests', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', fakeStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('calls a blocked or dropped request a network failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(stream()).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('lets a stop by the visitor stay a stop', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('aborted', 'AbortError'));

    await expect(stream()).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('keeps the code the API gave', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json(
        { success: false, error: { code: 'DAILY_LIMIT', message: 'Come back tomorrow.' } },
        { status: 429 }
      )
    );

    await expect(stream()).rejects.toMatchObject({ code: 'DAILY_LIMIT', status: 429 });
  });

  it('calls a page that is not the API a server outage with its status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<html>', { status: 502 }));

    await expect(stream()).rejects.toMatchObject({ code: 'SERVER_UNAVAILABLE', status: 502 });
  });

  it('carries the code of an error sent inside the stream', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      sseResponse(block('error', { code: 'MODEL_TIMEOUT', message: 'Internal Server Error' }))
    );

    await expect(stream()).rejects.toMatchObject({ code: 'MODEL_TIMEOUT' });
  });

  it('notices an answer that stopped before the server said it was done', async () => {
    const events: ChatStreamEvent[] = [];
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      sseResponse(block('delta', { text: 'Artur builds ' }))
    );

    await expect(stream(events)).rejects.toMatchObject({ code: 'STREAM_CUT' });
    expect(events).toEqual([{ type: 'delta', text: 'Artur builds ' }]);
  });

  it('finishes quietly when the server closes the answer properly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      sseResponse(
        block('delta', { text: 'Hi' }) + block('done', { status: 'ok', modelUsed: 'model' })
      )
    );

    await expect(stream()).resolves.toBeUndefined();
  });

  it('gives the same codes when a conversation cannot be started', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(createSession('model', 'title')).rejects.toMatchObject({ code: 'NETWORK' });
  });
});
