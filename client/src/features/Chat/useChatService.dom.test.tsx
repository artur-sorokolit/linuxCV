import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nContext } from '@/i18n/I18nContext';
import { englishBundle } from '@/i18n/localeBundles';
import type { ChatSession, Message } from './chatTypes';
import type { ChatStreamEvent } from './streamEvents';
import * as api from './chatApi';
import { useChatService } from './useChatService';

vi.mock('./chatApi');

const OLD_CHAT: ChatSession = {
  id: 'old-chat',
  title: 'Old question',
  model: 'vendor/model',
  created_at: '2026-12-20T10:00:00.000Z',
};

const EARLIER_CHAT: ChatSession = { ...OLD_CHAT, id: 'earlier-chat', title: 'Earlier question' };
const EARLIER_MESSAGES: Message[] = [{ role: 'user', content: 'Earlier question' }];

const inEnglish = ({ children }: { children: ReactNode }) => (
  <I18nContext value={englishBundle}>{children}</I18nContext>
);

const renderChat = () => renderHook(() => useChatService(), { wrapper: inEnglish });

const deferred = <Value,>() => {
  let resolve: (value: Value) => void = () => {};
  const promise = new Promise<Value>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
};

const pendingReply = () => {
  const { promise, resolve } = deferred<void>();
  let send: (event: ChatStreamEvent) => void = () => {};
  vi.mocked(api.streamMessage).mockImplementation(async (_text, _id, _model, _signal, onEvent) => {
    send = onEvent;
    await promise;
  });
  return {
    arrives: (text: string) => send({ type: 'delta', text }),
    ends: () => resolve(),
  };
};

const askInNewChat = async () => {
  const hook = renderChat();
  act(() => void hook.result.current.sendMessage('Old question'));
  await waitFor(() => expect(api.streamMessage).toHaveBeenCalled());
  return hook.result;
};

describe('useChatService', () => {
  beforeEach(() => {
    vi.mocked(api.fetchSessions).mockResolvedValue([EARLIER_CHAT]);
    vi.mocked(api.fetchModels).mockResolvedValue([]);
    vi.mocked(api.createSession).mockResolvedValue(OLD_CHAT);
    vi.mocked(api.fetchSessionHistory).mockResolvedValue(EARLIER_MESSAGES);
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.resetAllMocks();
  });

  it('adds the finished reply to the chat it was asked in', async () => {
    const reply = pendingReply();
    const chat = await askInNewChat();

    await act(async () => {
      reply.arrives('The answer');
      reply.ends();
    });
    expect(chat.current.streaming).toEqual({ text: 'The answer', done: true });
    act(() => chat.current.onStreamRevealed());

    expect(chat.current.messages.map(({ content }) => content)).toEqual([
      'Old question',
      'The answer',
    ]);
    expect(chat.current.isLoading).toBe(false);
  });

  it('keeps a reply to the old chat out of a new one', async () => {
    const reply = pendingReply();
    const chat = await askInNewChat();
    act(() => reply.arrives('The start of'));

    act(() => chat.current.startNewChat());
    await act(async () => {
      reply.arrives(' an old answer');
      reply.ends();
    });

    expect(chat.current.streaming).toBeNull();
    expect(chat.current.messages).toEqual([]);
    expect(chat.current.currentSessionId).toBeNull();
    expect(chat.current.isLoading).toBe(false);
  });

  it('keeps a reply to the old chat out of one opened from the history', async () => {
    const reply = pendingReply();
    const chat = await askInNewChat();
    act(() => reply.arrives('The start of'));

    await act(() => chat.current.loadSession(EARLIER_CHAT.id));
    await act(async () => {
      reply.arrives(' an old answer');
      reply.ends();
    });

    expect(chat.current.streaming).toBeNull();
    expect(chat.current.messages).toEqual(EARLIER_MESSAGES);
    expect(chat.current.currentSessionId).toBe(EARLIER_CHAT.id);
  });

  it('stays in the new chat when the old one is still being created', async () => {
    const created = deferred<ChatSession>();
    vi.mocked(api.createSession).mockReturnValue(created.promise);
    const { result: chat } = renderChat();
    act(() => void chat.current.sendMessage('Old question'));

    act(() => chat.current.startNewChat());
    await act(async () => created.resolve(OLD_CHAT));

    expect(chat.current.currentSessionId).toBeNull();
    expect(vi.mocked(api.streamMessage).mock.calls[0].slice(0, 2)).toEqual([
      'Old question',
      OLD_CHAT.id,
    ]);
  });

  it('lets the server finish an answer that is no longer on screen', async () => {
    pendingReply();
    const chat = await askInNewChat();
    const signal = vi.mocked(api.streamMessage).mock.calls[0][3];

    act(() => chat.current.startNewChat());

    expect(signal.aborted).toBe(false);
  });

  it('keeps the part that arrived when the visitor stops the answer', async () => {
    vi.mocked(api.streamMessage).mockImplementation(
      (_text, _id, _model, signal, onEvent) =>
        new Promise((_resolve, reject) => {
          onEvent({ type: 'delta', text: 'Half an' });
          signal.addEventListener('abort', () => reject(signal.reason));
        })
    );
    const chat = await askInNewChat();

    await act(async () => chat.current.stopGeneration());

    expect(chat.current.messages.at(-1)).toEqual({ role: 'assistant', content: 'Half an' });
    expect(chat.current.isLoading).toBe(false);
  });
});
