import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  completionContent,
  fetchClient,
  upstreamErrorMessage,
  upstreamProviderCode,
  UpstreamError,
} from './openrouterApi';

const respond = (status: number, body: string, headers: Record<string, string> = {}) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body, { status, headers }));

describe('fetchClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('posts JSON with the bearer key and returns the parsed body', async () => {
    const fetchSpy = respond(200, '{"choices":[]}');

    const body = await fetchClient.post(
      'https://upstream.test',
      { a: 1 },
      {
        apiKey: 'key-1',
        timeoutMs: 1000,
      }
    );

    expect(body).toEqual({ choices: [] });
    const [, init] = fetchSpy.mock.calls[0] ?? [];
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe('{"a":1}');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer key-1');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('leaves the key out when there is none', async () => {
    const fetchSpy = respond(200, '{"data":[]}');

    await fetchClient.get('https://upstream.test', { timeoutMs: 1000 });

    const [, init] = fetchSpy.mock.calls[0] ?? [];
    expect(new Headers(init?.headers).has('authorization')).toBe(false);
  });

  it('turns an error status into an UpstreamError with status, headers and body', async () => {
    respond(429, '{"error":{"message":"slow down"}}', { 'retry-after': '30' });

    const failure = await fetchClient
      .post('https://upstream.test', {}, { timeoutMs: 1000 })
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(UpstreamError);
    expect(failure).toMatchObject({ status: 429, data: { error: { message: 'slow down' } } });
    expect(failure instanceof UpstreamError && failure.headers.get('retry-after')).toBe('30');
  });
});

describe('reading OpenRouter bodies', () => {
  it('reads the first completion', () => {
    expect(completionContent({ choices: [{ message: { content: 'Hi' } }] })).toBe('Hi');
  });

  it('reads nothing from an unexpected shape', () => {
    expect(completionContent({ choices: 'nope' })).toBeUndefined();
    expect(completionContent(null)).toBeUndefined();
  });

  it('reads the error message and the provider code', () => {
    const data = { error: { message: 'boom', metadata: { provider_code: 'rate_limit' } } };

    expect(upstreamErrorMessage(data)).toBe('boom');
    expect(upstreamProviderCode(data)).toBe('rate_limit');
  });
});
