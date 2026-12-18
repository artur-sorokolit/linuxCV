import { API_BASE_URL } from '@/core/config/api';
import type { ChatModel } from '@/core/config/chatConfig';
import type { ApiError, ChatSession, Message } from './Chat';
import { chatStreamEvents, type ChatStreamEvent } from './streamEvents';
import { getVisitorId } from './visitorId';

async function request<T>(endpoint: string, init: RequestInit = {}): Promise<T> {
  const resp = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...init,
    headers: { 'x-visitor-id': getVisitorId(), ...init.headers },
  });

  const data = await resp.json();

  if (!resp.ok) {
    const apiErr: ApiError = data.error ?? { message: 'Server error' };
    throw new Error(apiErr.message);
  }
  return data as T;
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
  const resp = await fetch(`${API_BASE_URL}/api/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-visitor-id': getVisitorId(),
    },
    body: JSON.stringify({ message: text, sessionId, model }),
    signal,
  });

  if (!resp.ok) {
    const data = (await resp.json().catch(() => null)) as { error?: ApiError } | null;
    throw new Error(data?.error?.message ?? 'Server error');
  }
  if (!resp.body) {
    throw new Error('The reply stream is empty');
  }

  for await (const event of chatStreamEvents(resp.body)) {
    onEvent(event);
  }
};
