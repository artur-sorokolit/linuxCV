import { API_BASE_URL } from '@/core/config/api';
import type { ChatModel } from '@/core/config/chatConfig';
import type { ApiError, ChatSession, Message } from './chatTypes';
import { ChatRequestError } from './chatError';
import { chatStreamEvents, type ChatStreamEvent } from './streamEvents';
import { getVisitorId } from './visitorId';

const isAbort = (error: unknown) => error instanceof DOMException && error.name === 'AbortError';

const send = async (endpoint: string, init: RequestInit): Promise<Response> => {
  try {
    return await fetch(`${API_BASE_URL}${endpoint}`, {
      ...init,
      headers: { 'x-visitor-id': getVisitorId(), ...init.headers },
    });
  } catch (error) {
    if (isAbort(error)) {
      throw error;
    }
    throw new ChatRequestError('NETWORK', 'The request did not reach the API', 0);
  }
};

const failureOf = async (resp: Response): Promise<ChatRequestError> => {
  const data = (await resp.json().catch(() => null)) as { error?: ApiError } | null;
  const apiError = data?.error;
  return apiError?.code
    ? new ChatRequestError(apiError.code, apiError.message, resp.status)
    : new ChatRequestError('SERVER_UNAVAILABLE', `HTTP ${resp.status}`, resp.status);
};

async function request<T>(endpoint: string, init: RequestInit = {}): Promise<T> {
  const resp = await send(endpoint, init);
  if (!resp.ok) {
    throw await failureOf(resp);
  }
  return (await resp.json()) as T;
}

export const fetchModels = async (): Promise<ChatModel[]> => {
  return request<ChatModel[]>('/api/chat/models');
};

export const fetchSessions = async (): Promise<ChatSession[]> => {
  return request<ChatSession[]>('/api/chat/sessions');
};

export const createSession = async (
  model: string,
  title: string,
  signal?: AbortSignal
): Promise<ChatSession> => {
  return request<ChatSession>('/api/chat/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, title }),
    signal,
  });
};

export const fetchSessionHistory = async (sessionId: string): Promise<Message[]> => {
  return request<Message[]>(`/api/chat/sessions/${sessionId}/history`);
};

/* ------------------------------------------------------------------ */
/* Messaging */
export const streamMessage = async (
  text: string,
  sessionId: string,
  model: string,
  signal: AbortSignal,
  onEvent: (event: ChatStreamEvent) => void
): Promise<void> => {
  const resp = await send('/api/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: text, sessionId, model }),
    signal,
  });

  if (!resp.ok) {
    throw await failureOf(resp);
  }
  if (!resp.body) {
    throw new ChatRequestError('STREAM_CUT', 'The reply stream is empty', resp.status);
  }

  if (!(await readUntilDone(resp.body, onEvent))) {
    throw new ChatRequestError('STREAM_CUT', 'The reply stopped before it was done', resp.status);
  }
};

const readUntilDone = async (
  body: ReadableStream<Uint8Array>,
  onEvent: (event: ChatStreamEvent) => void
): Promise<boolean> => {
  try {
    for await (const event of chatStreamEvents(body)) {
      if (event.type === 'error') {
        throw new ChatRequestError(event.code ?? 'UNKNOWN', event.message);
      }
      onEvent(event);
      if (event.type === 'done') {
        return true;
      }
    }
    return false;
  } catch (error) {
    if (error instanceof ChatRequestError || isAbort(error)) {
      throw error;
    }
    return false;
  }
};
