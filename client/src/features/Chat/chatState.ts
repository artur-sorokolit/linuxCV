import { FALLBACK_MODEL, type ChatModel } from '@/core/config/chatConfig';
import type { ChatSession, Message } from './chatTypes';

export type ChatState = {
  messages: Message[];
  sessions: ChatSession[];
  currentSessionId: string | null;
  models: ChatModel[];
  selectedModel: ChatModel;
  isLoading: boolean;
};

export type ChatAction =
  | { type: 'SET_SESSIONS'; payload: ChatSession[] }
  | { type: 'ADD_SESSION'; payload: ChatSession }
  | { type: 'SET_CURRENT_SESSION'; payload: string | null }
  | { type: 'SET_MESSAGES'; payload: Message[] }
  | { type: 'APPEND_MESSAGES'; payload: Message[] }
  | { type: 'SET_MODELS'; payload: ChatModel[] }
  | { type: 'SET_MODEL'; payload: ChatModel }
  | { type: 'SET_LOADING'; payload: boolean };

export const emptyChat: ChatState = {
  messages: [],
  sessions: [],
  currentSessionId: null,
  models: [FALLBACK_MODEL],
  selectedModel: FALLBACK_MODEL,
  isLoading: false,
};

const withModels = (state: ChatState, models: ChatModel[]): ChatState => {
  const [serverDefault] = models;
  if (!serverDefault) {
    return state;
  }
  const stillOffered = models.find(({ id }) => id === state.selectedModel.id);
  return { ...state, models, selectedModel: stillOffered ?? serverDefault };
};

export const chatReducer = (state: ChatState, action: ChatAction): ChatState => {
  switch (action.type) {
    case 'SET_SESSIONS':
      return { ...state, sessions: action.payload };
    case 'ADD_SESSION':
      return { ...state, sessions: [action.payload, ...state.sessions] };
    case 'SET_CURRENT_SESSION':
      return { ...state, currentSessionId: action.payload };
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    case 'APPEND_MESSAGES':
      return { ...state, messages: [...state.messages, ...action.payload] };
    case 'SET_MODELS':
      return withModels(state, action.payload);
    case 'SET_MODEL':
      return { ...state, selectedModel: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
  }
};
