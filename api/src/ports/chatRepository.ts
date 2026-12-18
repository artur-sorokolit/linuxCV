import type {
  ChatMessage,
  ChatSession,
  StoredMessage,
  TurnStatus,
  VisitorFootprint,
} from '../chat/chatTypes';

export interface NewSession {
  id: string;
  title: string;
  model: string;
  visitorToken: string;
  ipHash: string;
}

export interface ChatTurn {
  sessionId: string;
  question: string;
  answer: string;
  status: TurnStatus;
  model: string;
  modelUsed: string;
  error: string | null;
  latencyMs: number | null;
}

export interface ChatRepository {
  rememberVisitor(footprint: VisitorFootprint): Promise<void>;
  createSession(session: NewSession): Promise<ChatSession>;
  listSessions(visitorToken: string): Promise<ChatSession[]>;
  findSession(sessionId: string, visitorToken: string): Promise<ChatSession | undefined>;
  getConversation(sessionId: string, limit: number): Promise<StoredMessage[]>;
  getModelContext(sessionId: string, limit: number): Promise<ChatMessage[]>;
  recordTurn(turn: ChatTurn): Promise<void>;
  renameSession(sessionId: string, title: string): Promise<void>;
  purgeConversationsOlderThan(days: number): Promise<number>;
}
