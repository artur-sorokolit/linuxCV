import type { TurnStatus } from '../chat/chatTypes';

export const CONVERSATION_FILTERS = ['all', 'problems', 'unreviewed'] as const;

export type ConversationFilter = (typeof CONVERSATION_FILTERS)[number];

export interface ConversationSummary {
  id: string;
  title: string | null;
  createdAt: string;
  lastActivityAt: string;
  messageCount: number;
  country: string | null;
  browser: string | null;
  os: string | null;
  isBot: boolean;
  firstQuestion: string | null;
  refusedTurns: number;
  failedTurns: number;
  reviewedAt: string | null;
  ownerNote: string | null;
}

export interface LoggedMessage {
  seq: number;
  role: 'user' | 'assistant';
  content: string;
  status: TurnStatus | null;
  modelUsed: string | null;
  latencyMs: number | null;
  error: string | null;
  createdAt: string;
}

export interface Conversation extends ConversationSummary {
  messages: LoggedMessage[];
}

export interface ConversationPage {
  conversations: ConversationSummary[];
  hasMore: boolean;
}

export interface OwnerReview {
  reviewed: boolean;
  note: string | null;
}

export interface ConversationLog {
  list(filter: ConversationFilter, page: number): Promise<ConversationPage>;
  find(id: string): Promise<Conversation | undefined>;
  review(id: string, review: OwnerReview): Promise<boolean>;
}
