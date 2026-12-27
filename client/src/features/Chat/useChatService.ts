import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { ChatModel } from '@/core/config/chatConfig';
import { track } from '@/core/analytics/analytics';
import { logger } from '@/core/analytics/logger';
import { useI18n } from '@/i18n/I18nContext';
import type { MessageOrigin, StreamingReply } from './chatTypes';
import * as api from './chatApi';
import { ChatRequestError } from './chatError';
import { loadChatSnapshot, saveChatSnapshot, tabSnapshotStorage } from './chatSnapshot';
import { chatReducer, emptyChat, type ChatState } from './chatState';
import { failedReply, isStopped } from './failedReply';
import { useStickToBottom } from './useStickToBottom';

const TITLE_LENGTH = 30;

const withHint = (message: string, origin?: MessageOrigin) =>
  origin?.hint ? `${origin.hint}\n\n${message}` : message;

const restoredChat = (base: ChatState): ChatState => ({
  ...base,
  ...loadChatSnapshot(tabSnapshotStorage()),
});

export const useChatService = () => {
  const { t } = useI18n();
  const [state, dispatch] = useReducer(chatReducer, emptyChat, restoredChat);
  const [input, setInput] = useState('');
  const [isHistoryOpen, setHistoryOpen] = useState(false);
  const [streaming, setStreaming] = useState<StreamingReply | null>(null);
  const streamingRef = useRef<StreamingReply | null>(null);
  const replyOnScreenRef = useRef<AbortController | null>(null);
  const { messagesEndRef, messagesScrollRef, stickToBottom } = useStickToBottom({
    messages: state.messages,
    isLoading: state.isLoading,
    streamText: streaming?.text,
  });

  const updateStreaming = useCallback((next: StreamingReply | null) => {
    streamingRef.current = next;
    setStreaming(next);
  }, []);

  useEffect(() => {
    saveChatSnapshot(tabSnapshotStorage(), {
      currentSessionId: state.currentSessionId,
      messages: state.messages,
    });
  }, [state.currentSessionId, state.messages]);

  useEffect(() => () => replyOnScreenRef.current?.abort(), []);

  const refreshSessions = useCallback(() => {
    api
      .fetchSessions()
      .then((sessions) => dispatch({ type: 'SET_SESSIONS', payload: sessions }))
      .catch((error) => console.error('Failed to fetch sessions:', error));
  }, []);

  useEffect(() => {
    refreshSessions();
    api
      .fetchModels()
      .then((models) => dispatch({ type: 'SET_MODELS', payload: models }))
      .catch((error) => console.error('Failed to fetch models:', error));
  }, [refreshSessions]);

  const stopGeneration = useCallback(() => {
    if (replyOnScreenRef.current) {
      track({ name: 'chat_generation_stopped' });
      replyOnScreenRef.current.abort();
    }
  }, []);

  const leaveReplyInBackground = useCallback(() => {
    replyOnScreenRef.current = null;
    updateStreaming(null);
    dispatch({ type: 'SET_LOADING', payload: false });
  }, [updateStreaming]);

  const startNewChat = useCallback(() => {
    leaveReplyInBackground();
    dispatch({ type: 'SET_CURRENT_SESSION', payload: null });
    dispatch({ type: 'SET_MESSAGES', payload: [] });
    setHistoryOpen(false);
  }, [leaveReplyInBackground]);

  const loadSession = useCallback(
    async (sessionId: string) => {
      try {
        const history = await api.fetchSessionHistory(sessionId);
        const session = state.sessions.find(({ id }) => id === sessionId);
        const model = state.models.find(({ id }) => id === session?.model);
        if (model) {
          dispatch({ type: 'SET_MODEL', payload: model });
        }
        leaveReplyInBackground();
        dispatch({ type: 'SET_MESSAGES', payload: history });
        dispatch({ type: 'SET_CURRENT_SESSION', payload: sessionId });
        setHistoryOpen(false);
        track({ name: 'chat_session_loaded', properties: { message_count: history.length } });
      } catch (error) {
        console.error('Failed to load session:', error);
      }
    },
    [state.sessions, state.models, leaveReplyInBackground]
  );

  const finishStreaming = useCallback(() => {
    const content = streamingRef.current?.text || t.chat.noResponse;
    updateStreaming(null);
    dispatch({ type: 'APPEND_MESSAGES', payload: [{ role: 'assistant', content }] });
    refreshSessions();
  }, [refreshSessions, t.chat.noResponse, updateStreaming]);

  const sendMessage = useCallback(
    async (text: string, suggested = false, origin?: MessageOrigin) => {
      const message = text.trim();
      if (!message || state.isLoading || streamingRef.current) {
        return;
      }
      const model = state.selectedModel.id;

      track({
        name: 'chat_message_sent',
        properties: {
          model_id: model,
          message_length: message.length,
          is_new_session: !state.currentSessionId,
          suggested,
        },
      });
      stickToBottom();
      dispatch({
        type: 'APPEND_MESSAGES',
        payload: [{ role: 'user', content: message, origin }],
      });
      setInput('');
      dispatch({ type: 'SET_LOADING', payload: true });

      const controller = new AbortController();
      replyOnScreenRef.current = controller;
      const isOnScreen = () => replyOnScreenRef.current === controller;
      let received = '';

      const show = (reply: string) => {
        received = reply;
        if (isOnScreen()) {
          updateStreaming({ text: reply, done: false });
        }
      };

      const openSession = async (): Promise<string> => {
        const session = await api.createSession(
          model,
          message.slice(0, TITLE_LENGTH),
          controller.signal
        );
        dispatch({ type: 'ADD_SESSION', payload: session });
        if (isOnScreen()) {
          dispatch({ type: 'SET_CURRENT_SESSION', payload: session.id });
        }
        return session.id;
      };

      try {
        const sessionId = state.currentSessionId ?? (await openSession());
        await api.streamMessage(
          withHint(message, origin),
          sessionId,
          model,
          controller.signal,
          (event) => {
            if (event.type === 'delta') {
              show(received + event.text);
            } else if (event.type === 'replace') {
              show(event.text);
            }
          }
        );

        track({
          name: 'chat_response_received',
          properties: { model_id: model, reply_length: received.length },
        });
        if (!isOnScreen()) {
          refreshSessions();
        } else if (received) {
          updateStreaming({ text: received, done: true });
        } else {
          finishStreaming();
        }
      } catch (error) {
        if (!isStopped(error)) {
          console.error('Chat error:', error);
          logger.error('chat request failed', {
            model_id: model,
            error_name: error instanceof Error ? error.name : 'unknown',
            error_code: error instanceof ChatRequestError ? error.code : 'UNKNOWN',
          });
        }
        if (isOnScreen()) {
          updateStreaming(null);
          dispatch({ type: 'APPEND_MESSAGES', payload: failedReply(error, received, t.chat) });
        }
      } finally {
        if (isOnScreen()) {
          replyOnScreenRef.current = null;
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      }
    },
    [
      state.isLoading,
      state.currentSessionId,
      state.selectedModel.id,
      finishStreaming,
      refreshSessions,
      stickToBottom,
      updateStreaming,
      t,
    ]
  );

  const retryLastMessage = useCallback(() => {
    const lastUserIndex = state.messages.findLastIndex((message) => message.role === 'user');
    if (lastUserIndex < 0) {
      return;
    }
    const { content, origin } = state.messages[lastUserIndex];
    dispatch({ type: 'SET_MESSAGES', payload: state.messages.slice(0, lastUserIndex) });
    void sendMessage(content, false, origin);
  }, [state.messages, sendMessage]);

  const setSelectedModel = useCallback((model: ChatModel) => {
    dispatch({ type: 'SET_MODEL', payload: model });
  }, []);

  return {
    messages: state.messages,
    sessions: state.sessions,
    currentSessionId: state.currentSessionId,
    models: state.models,
    selectedModel: state.selectedModel,
    isLoading: state.isLoading,
    input,
    setInput,
    isHistoryOpen,
    setHistoryOpen,
    messagesEndRef,
    messagesScrollRef,
    streaming,
    onStreamRevealed: finishStreaming,
    startNewChat,
    loadSession,
    sendMessage,
    retryLastMessage,
    setSelectedModel,
    stopGeneration,
  };
};
