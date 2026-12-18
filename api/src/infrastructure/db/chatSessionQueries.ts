import { and, desc, eq, lt, notExists, sql } from 'drizzle-orm';
import type { ChatSession } from '../../chat/chatTypes';
import type { NewSession } from '../../ports/chatRepository';
import type { Database } from './createDb';
import { chatSessions, visitors } from './schema';
import { isoSecondsAgo } from './sqlTime';

const SESSIONS_PER_VISITOR = 50;
const SECONDS_PER_DAY = 24 * 60 * 60;

const lastActivity = sql`COALESCE(${chatSessions.lastMessageAt}, ${chatSessions.createdAt})`;

const sessionColumns = {
  id: chatSessions.id,
  title: sql<string>`COALESCE(${chatSessions.title}, '')`,
  model: sql<string>`COALESCE(${chatSessions.model}, '')`,
  message_count: chatSessions.messageCount,
  created_at: chatSessions.createdAt,
  last_message_at: chatSessions.lastMessageAt,
};

export const createSession = async (db: Database, session: NewSession): Promise<ChatSession> => {
  const [created] = await db.insert(chatSessions).values(session).returning(sessionColumns);
  if (!created) {
    throw new Error('Failed to create chat session');
  }
  return created;
};

export const listSessions = (db: Database, visitorToken: string): Promise<ChatSession[]> =>
  db
    .select(sessionColumns)
    .from(chatSessions)
    .where(eq(chatSessions.visitorToken, visitorToken))
    .orderBy(desc(lastActivity), desc(sql`rowid`))
    .limit(SESSIONS_PER_VISITOR);

export const findSession = (
  db: Database,
  sessionId: string,
  visitorToken: string
): Promise<ChatSession | undefined> =>
  db
    .select(sessionColumns)
    .from(chatSessions)
    .where(and(eq(chatSessions.id, sessionId), eq(chatSessions.visitorToken, visitorToken)))
    .get();

export const renameSession = async (db: Database, sessionId: string, title: string) => {
  await db.update(chatSessions).set({ title }).where(eq(chatSessions.id, sessionId));
};

export const purgeConversationsOlderThan = async (db: Database, days: number) => {
  const [removed] = await db.batch([
    db.delete(chatSessions).where(lt(lastActivity, isoSecondsAgo(days * SECONDS_PER_DAY))),
    db
      .delete(visitors)
      .where(
        notExists(
          db
            .select({ token: chatSessions.visitorToken })
            .from(chatSessions)
            .where(eq(chatSessions.visitorToken, visitors.token))
        )
      ),
  ]);
  return removed.meta.changes;
};
