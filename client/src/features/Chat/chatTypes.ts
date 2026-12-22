export type MessageOrigin = {
  tag: string;
  hint?: string;
};

export type Message = {
  role: 'user' | 'assistant';
  content: string;
  origin?: MessageOrigin;
  isError?: boolean;
};

export type ChatSession = {
  id: string;
  title: string;
  model: string;
  created_at: string;
};

export type StreamingReply = {
  text: string;
  done: boolean;
};

export type ApiError = {
  message: string;
  code?: string;
  details?: unknown;
};
