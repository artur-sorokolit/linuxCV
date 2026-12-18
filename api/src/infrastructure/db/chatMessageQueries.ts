import { and, desc, eq, max, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import type { ChatMessage, StoredMessage, TurnStatus } from '../../chat/chatTypes';
import type { ChatTurn } from '../../ports/chatRepository';
import type { Database } from './createDb';
import { chatMessages, chatSessions } from './schema';
import { isoNow } from './sqlTime';

const answers = alias(chatMessages, 'answers');

const turnStatus = sql<TurnStatus>`COALESCE(${chatMessages.status}, ${answers.status})`;

const answerToQuestion = and(
  eq(chatMessages.role, 'user'),
  eq(answers.sessionId, chatMessages.sessionId),
  eq(answers.seq, sql`${chatMessages.seq} + 1`)
);

const latestWithOutcome = async (
  db: Database,
  condition: SQL | undefined,
  limit: number
): Promise<StoredMessage[]> => {
  const newestFirst = await db
    .select({ role: chatMessages.role, content: chatMessages.content, status: turnStatus })
    .from(chatMessages)
    .leftJoin(answers, answerToQuestion)
    .where(condition)
    .orderBy(desc(chatMessages.seq))
    .limit(limit);
  return newestFirst.reverse();
};

const nextSeq = (db: Database, sessionId: string) =>
  sql`(${db
    .select({ next: sql`COALESCE(${max(chatMessages.seq)}, 0) + 1` })
    .from(chatMessages)
    .where(eq(chatMessages.sessionId, sessionId))})`;

export const getConversation = (
  db: Database,
  sessionId: string,
  limit: number
): Promise<StoredMessage[]> => latestWithOutcome(db, eq(chatMessages.sessionId, sessionId), limit);

export const getModelContext = async (
  db: Database,
  sessionId: string,
  limit: number
): Promise<ChatMessage[]> => {
  const okExchanges = await latestWithOutcome(
    db,
    and(eq(chatMessages.sessionId, sessionId), eq(turnStatus, 'ok')),
    limit
  );
  return okExchanges.map(({ role, content }) => ({ role, content }));
};

export const recordTurn = async (db: Database, turn: ChatTurn) => {
  await db.batch([
    db.insert(chatMessages).values({
      sessionId: turn.sessionId,
      seq: nextSeq(db, turn.sessionId),
      role: 'user',
      content: turn.question,
    }),
    db.insert(chatMessages).values({
      sessionId: turn.sessionId,
      seq: nextSeq(db, turn.sessionId),
      role: 'assistant',
      content: turn.answer,
      status: turn.status,
      model: turn.model,
      modelUsed: turn.modelUsed,
      error: turn.error,
      latencyMs: turn.latencyMs,
    }),
    db
      .update(chatSessions)
      .set({ messageCount: sql`${chatSessions.messageCount} + 2`, lastMessageAt: isoNow })
      .where(eq(chatSessions.id, turn.sessionId)),
  ]);
};
