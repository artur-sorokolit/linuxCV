import type { TurnStatus } from '../chat/chatTypes';

export const VISITOR_KINDS = ['people', 'bots'] as const;

export type VisitorKind = (typeof VISITOR_KINDS)[number];

export const ACTIVITY_PERIODS = [1, 7, 30] as const;

export type ActivityPeriod = (typeof ACTIVITY_PERIODS)[number];

export const ANSWER_PROBLEMS = ['refused', 'error'] as const satisfies readonly TurnStatus[];

export type AnswerProblem = (typeof ANSWER_PROBLEMS)[number];

export interface ConversationFilter {
  search: string;
  visitors?: VisitorKind;
  days?: ActivityPeriod;
  answers: AnswerProblem[];
  unreviewed: boolean;
}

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
  total: number;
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
