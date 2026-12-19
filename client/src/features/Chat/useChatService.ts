import { useReducer, useCallback, useEffect, useRef, useState } from 'react';
import { FALLBACK_MODEL, type ChatModel } from '@/core/config/chatConfig';
import type { Message, MessageOrigin, ChatSession, StreamingReply } from './chatTypes';
import * as api from './chatApi';
import { ChatRequestError, describeChatError } from './chatError';
import { isNearBottom } from './streamView';
import { loadChatSnapshot, saveChatSnapshot, tabSnapshotStorage } from './chatSnapshot';
import { track } from '@/core/analytics/analytics';
import { logger } from '@/core/analytics/logger';
import { useI18n } from '@/i18n/I18nContext';

type State = {
  messages: Message[];
  sessions: ChatSession[];
  currentSessionId: string | null;
  models: ChatModel[];
  selectedModel: ChatModel;
  isLoading: boolean;
};

type Action =
  | { type: 'SET_SESSIONS'; payload: ChatSession[] }
  | { type: 'ADD_SESSION'; payload: ChatSession }
  | { type: 'SET_CURRENT_SESSION'; payload: string | null }
  | { type: 'SET_MESSAGES'; payload: Message[] }
  | { type: 'APPEND_MESSAGE'; payload: Message }
  | { type: 'SET_MODELS'; payload: ChatModel[] }
  | { type: 'SET_MODEL'; payload: ChatModel }
  | { type: 'SET_LOADING'; payload: boolean };

const initialState: State = {
  messages: [],
  sessions: [],
  currentSessionId: null,
  models: [FALLBACK_MODEL],
  selectedModel: FALLBACK_MODEL,
  isLoading: false,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_SESSIONS':
      return { ...state, sessions: action.payload };
    case 'ADD_SESSION':
      return { ...state, sessions: [action.payload, ...state.sessions] };
    case 'SET_CURRENT_SESSION':
      return { ...state, currentSessionId: action.payload };
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    case 'APPEND_MESSAGE':
      return { ...state, messages: [...state.messages, action.payload] };
    case 'SET_MODELS': {
      if (action.payload.length === 0) {
        return state;
      }
      // The server leads with its default, and keeps any pick the user already made.
      const stillOffered = action.payload.find((m) => m.id === state.selectedModel.id);
      return { ...state, models: action.payload, selectedModel: stillOffered || action.payload[0] };
    }
    case 'SET_MODEL':
      return { ...state, selectedModel: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
}

const withHint = (message: string, origin?: MessageOrigin) =>
  origin?.hint ? `${origin.hint}\n\n${message}` : message;

const getRandomSuggestions = (suggestions: readonly string[]) => {
  return [...suggestions].sort(() => 0.5 - Math.random()).slice(0, 2);
};

export const useChatService = () => {
  const { t } = useI18n();
  const [state, dispatch] = useReducer(
    reducer,
    initialState,
    (base): State => ({
      ...base,
      ...loadChatSnapshot(tabSnapshotStorage()),
    })
  );
  const [isModelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [isHistoryOpen, setHistoryOpen] = useState(false);
  const [activeSuggestions, setActiveSuggestions] = useState(() => t.chat.suggestions.slice(0, 2));
  const [streaming, setStreaming] = useState<StreamingReply | null>(null);
  const streamingRef = useRef<StreamingReply | null>(null);
  const streamTextRef = useRef('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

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

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    const container = messagesScrollRef.current;
    if (!container) {
      return;
    }
    const onScroll = () => {
      stickToBottomRef.current = isNearBottom(container);
    };
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, []);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      track({ name: 'chat_generation_stopped' });
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (stickToBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state.messages, state.isLoading]);

  useEffect(() => {
    const container = messagesScrollRef.current;
    if (container && stickToBottomRef.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [streaming?.text]);

  useEffect(() => {
    if (state.messages.length === 0) {
      setActiveSuggestions(getRandomSuggestions(t.chat.suggestions));
    }
  }, [state.messages.length, t.chat.suggestions]);

  useEffect(() => {
    api
      .fetchSessions()
      .then((data) => dispatch({ type: 'SET_SESSIONS', payload: data }))
      .catch((e) => console.error('Failed to fetch sessions:', e));

    api
      .fetchModels()
      .then((data) => dispatch({ type: 'SET_MODELS', payload: data }))
      // On failure the fallback model stays, so the chat still works.
      .catch((e) => console.error('Failed to fetch models:', e));
  }, []);

  // The session is created on the first message, so an abandoned new chat
  // never leaves an empty "New Chat" row sitting in the history list.
  const startNewChat = useCallback(() => {
    dispatch({ type: 'SET_CURRENT_SESSION', payload: null });
    dispatch({ type: 'SET_MESSAGES', payload: [] });
    setHistoryOpen(false);
  }, []);

  const loadSession = useCallback(
    async (sessionId: string) => {
      try {
        const history = await api.fetchSessionHistory(sessionId);
        const session = state.sessions.find((s) => s.id === sessionId);
        if (session) {
          const model = state.models.find((m) => m.id === session.model);
          if (model) {
            dispatch({ type: 'SET_MODEL', payload: model });
          }
        }
        dispatch({ type: 'SET_MESSAGES', payload: history });
        dispatch({ type: 'SET_CURRENT_SESSION', payload: sessionId });
        setHistoryOpen(false);
        track({ name: 'chat_session_loaded', properties: { message_count: history.length } });
      } catch (e) {
        console.error('Failed to load session:', e);
      }
    },
    [state.sessions, state.models]
  );

  const [input, setInput] = useState('');

  const refreshSessionsInBackground = useCallback(() => {
    api
      .fetchSessions()
      .then((fresh) => dispatch({ type: 'SET_SESSIONS', payload: fresh }))
      .catch((err) => console.error('Failed to refresh sessions:', err));
  }, []);

  const finishStreaming = useCallback(() => {
    const finalText = streamTextRef.current;
    updateStreaming(null);
    dispatch({
      type: 'APPEND_MESSAGE',
      payload: { role: 'assistant', content: finalText || t.chat.noResponse },
    });
    refreshSessionsInBackground();
  }, [refreshSessionsInBackground, t.chat.noResponse, updateStreaming]);

  const sendMessage = useCallback(
    async (text: string, suggested = false, origin?: MessageOrigin) => {
      const message = text.trim();
      if (!message || state.isLoading || streamingRef.current) {
        return;
      }

      track({
        name: 'chat_message_sent',
        properties: {
          model_id: state.selectedModel.id,
          message_length: message.length,
          is_new_session: !state.currentSessionId,
          suggested,
        },
      });
      stickToBottomRef.current = true;
      dispatch({
        type: 'APPEND_MESSAGE',
        payload: { role: 'user', content: message, origin },
      });
      setInput('');
      streamTextRef.current = '';
      updateStreaming(null);
      dispatch({ type: 'SET_LOADING', payload: true });

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        let sessionId = state.currentSessionId;
        if (!sessionId) {
          const newSession = await api.createSession(
            state.selectedModel.id,
            message.slice(0, 30),
            controller.signal
          );
          dispatch({ type: 'ADD_SESSION', payload: newSession });
          sessionId = newSession.id;
          dispatch({ type: 'SET_CURRENT_SESSION', payload: sessionId });
        }

        await api.streamMessage(
          withHint(message, origin),
          sessionId,
          state.selectedModel.id,
          controller.signal,
          (event) => {
            switch (event.type) {
              case 'delta':
                streamTextRef.current += event.text;
                updateStreaming({ text: streamTextRef.current, done: false });
                break;
              case 'replace':
                streamTextRef.current = event.text;
                updateStreaming({ text: event.text, done: false });
                break;
              case 'error':
              case 'done':
                break;
            }
          }
        );

        const finalText = streamTextRef.current;
        track({
          name: 'chat_response_received',
          properties: {
            model_id: state.selectedModel.id,
            reply_length: finalText.length,
          },
        });
        if (finalText) {
          updateStreaming({ text: finalText, done: true });
        } else {
          finishStreaming();
        }
      } catch (e) {
        const partial = streamTextRef.current;
        updateStreaming(null);
        if (e instanceof Error && e.name === 'AbortError') {
          dispatch({
            type: 'APPEND_MESSAGE',
            payload: { role: 'assistant', content: partial || t.chat.stopped },
          });
        } else {
          console.error('Chat error:', e);
          logger.error('chat request failed', {
            model_id: state.selectedModel.id,
            error_name: e instanceof Error ? e.name : 'unknown',
            error_code: e instanceof ChatRequestError ? e.code : 'UNKNOWN',
          });
          const msg = describeChatError(e, t.chat.errors);
          if (partial) {
            dispatch({
              type: 'APPEND_MESSAGE',
              payload: { role: 'assistant', content: partial },
            });
          }
          dispatch({
            type: 'APPEND_MESSAGE',
            payload: { role: 'assistant', content: msg, isError: true },
          });
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    },
    [
      state.isLoading,
      state.currentSessionId,
      state.selectedModel.id,
      finishStreaming,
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
    isModelDropdownOpen,
    setModelDropdownOpen,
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
    // Conversation starters only, and they float over the empty state, so they
    // retire once there is a conversation for them to cover.
    activeSuggestions: state.messages.length === 0 ? activeSuggestions : [],
    stopGeneration,
  };
};
