import {
  and,
  eq,
  exists,
  gte,
  inArray,
  isNull,
  or,
  sql,
  type SQL,
  type SQLWrapper,
} from 'drizzle-orm';
import type { AnswerProblem, ConversationFilter } from '../../ports/conversationLog';
import type { Database } from './createDb';
import { chatMessages, chatSessions, visitors } from './schema';
import { isoSecondsAgo } from './sqlTime';

const SECONDS_PER_DAY = 86_400;

export const lastActivity = sql<string>`COALESCE(${chatSessions.lastMessageAt}, ${chatSessions.createdAt})`;

const spellings = (search: string): string[] => {
  const lower = search.toLowerCase();
  const capitalised = lower.charAt(0).toUpperCase() + lower.slice(1);
  return [...new Set([lower, capitalised, search.toUpperCase()])];
};

const includesAny = (text: SQLWrapper, words: string[]) =>
  or(...words.map((word) => sql`instr(lower(${text}), ${word}) > 0`));

const hasMessage = (db: Database, condition: SQL | undefined): SQL =>
  exists(
    db
      .select({ seq: chatMessages.seq })
      .from(chatMessages)
      .where(and(eq(chatMessages.sessionId, chatSessions.id), condition))
  );

const mentions = (db: Database, search: string): SQL | undefined => {
  const words = spellings(search);
  return or(
    hasMessage(db, includesAny(chatMessages.content, words)),
    includesAny(chatSessions.title, words),
    includesAny(chatSessions.ownerNote, words)
  );
};

const hasProblem = (db: Database, answers: AnswerProblem[]): SQL =>
  hasMessage(db, inArray(chatMessages.status, answers));

export const conversationCondition = (
  db: Database,
  { search, visitors: kind, days, answers, unreviewed }: ConversationFilter
): SQL | undefined =>
  and(
    search ? mentions(db, search) : undefined,
    kind ? eq(visitors.isBot, kind === 'bots') : undefined,
    days ? gte(lastActivity, isoSecondsAgo(days * SECONDS_PER_DAY)) : undefined,
    answers.length > 0 ? hasProblem(db, answers) : undefined,
    unreviewed ? isNull(chatSessions.reviewedAt) : undefined
  );
