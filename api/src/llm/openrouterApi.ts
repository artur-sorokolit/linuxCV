import { z } from 'zod';

export const CHAT_COMPLETIONS_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const CATALOG_URL = 'https://openrouter.ai/api/v1/models';

export interface RequestOptions {
  apiKey?: string;
  timeoutMs: number;
}

export interface StreamRequestOptions {
  apiKey?: string;
  signal: AbortSignal;
}

export interface OpenRouterClient {
  post(url: string, body: unknown, options: RequestOptions): Promise<unknown>;
  get(url: string, options: RequestOptions): Promise<unknown>;
  postStream(
    url: string,
    body: unknown,
    options: StreamRequestOptions
  ): Promise<ReadableStream<Uint8Array>>;
}

export class UpstreamError extends Error {
  constructor(
    readonly status: number,
    readonly headers: Headers,
    readonly data: unknown
  ) {
    super(`OpenRouter answered ${status}`);
  }
}

const errorBodySchema = z.object({
  error: z
    .object({
      message: z.string().optional(),
      metadata: z
        .object({ provider_code: z.string().optional(), error_type: z.string().optional() })
        .loose()
        .optional(),
    })
    .loose()
    .optional(),
});

export const upstreamErrorMessage = (data: unknown): string | undefined =>
  errorBodySchema.safeParse(data).data?.error?.message;

export const upstreamErrorType = (data: unknown): string | undefined =>
  errorBodySchema.safeParse(data).data?.error?.metadata?.error_type;

export const upstreamProviderCode = (data: unknown): string | undefined =>
  errorBodySchema.safeParse(data).data?.error?.metadata?.provider_code;

const completionSchema = z.object({
  choices: z
    .array(z.object({ message: z.object({ content: z.string().nullish() }).optional() }))
    .optional(),
});

export const completionContent = (body: unknown): string | undefined =>
  completionSchema.safeParse(body).data?.choices?.[0]?.message?.content ?? undefined;

const headersFor = (apiKey: string | undefined, json: boolean): Record<string, string> => ({
  ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
  ...(json ? { 'Content-Type': 'application/json' } : {}),
  'HTTP-Referer': 'https://artur-sorokolit.uk',
  'X-Title': 'linuxCV',
});

const parseBody = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  if (text === '') {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const send = async (url: string, init: RequestInit, timeoutMs: number): Promise<unknown> => {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  const body = await parseBody(response);
  if (!response.ok) {
    throw new UpstreamError(response.status, response.headers, body);
  }
  return body;
};

export const fetchClient: OpenRouterClient = {
  post: (url, body, { apiKey, timeoutMs }) =>
    send(
      url,
      { method: 'POST', headers: headersFor(apiKey, true), body: JSON.stringify(body) },
      timeoutMs
    ),
  get: (url, { apiKey, timeoutMs }) =>
    send(url, { method: 'GET', headers: headersFor(apiKey, false) }, timeoutMs),
  postStream: async (url, body, { apiKey, signal }) => {
    const response = await fetch(url, {
      method: 'POST',
      headers: headersFor(apiKey, true),
      body: JSON.stringify(body),
      signal,
    });
    if (!response.ok) {
      throw new UpstreamError(response.status, response.headers, await parseBody(response));
    }
    if (!response.body) {
      throw new Error('OpenRouter returned an empty stream');
    }
    return response.body;
  },
};
