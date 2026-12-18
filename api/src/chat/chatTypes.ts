export interface ChatSession {
  id: string;
  title: string;
  model: string;
  message_count: number;
  created_at?: string;
  last_message_at?: string | null;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export type TurnStatus = 'ok' | 'refused' | 'error';

export interface StoredMessage extends ChatMessage {
  status: TurnStatus;
}

export interface VisitorFootprint {
  token: string;
  ipHash: string;
  browser: string | null;
  os: string | null;
  isBot: boolean;
  country: string | null;
}

export interface ChatModel {
  id: string;
  name: string;
  provider: string;
  contextLength: number;
}

export interface LLMStream {
  modelUsed: string;
  text: AsyncGenerator<string>;
}

export interface LLMProvider {
  chatStream(
    message: string,
    history: ChatMessage[],
    model?: string,
    signal?: AbortSignal
  ): Promise<LLMStream>;
}
