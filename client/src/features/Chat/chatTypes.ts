export type Message = {
  role: 'user' | 'assistant';
  content: string;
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
