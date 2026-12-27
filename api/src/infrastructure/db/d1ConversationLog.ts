import { asc, count, desc, eq, sql } from 'drizzle-orm';
import type {
  Conversation,
  ConversationFilter,
  ConversationLog,
  ConversationPage,
  ConversationSummary,
  OwnerReview,
} from '../../ports/conversationLog';
import { conversationCondition, lastActivity } from './conversationCondition';
import type { Database } from './createDb';
import { chatMessages, chatSessions, visitors } from './schema';
import { isoNow } from './sqlTime';

const PAGE_SIZE = 50;

const answerCount = (status: string) =>
  sql<number>`(SELECT count(*) FROM chat_messages m WHERE m.session_id = ${chatSessions.id} AND m.role = 'assistant' AND m.status = ${status})`;

const summaryColumns = {
  id: chatSessions.id,
  title: chatSessions.title,
  createdAt: chatSessions.createdAt,
  lastActivityAt: lastActivity,
  messageCount: chatSessions.messageCount,
  country: visitors.country,
  browser: visitors.uaBrowser,
  os: visitors.uaOs,
  isBot: sql<boolean>`COALESCE(${visitors.isBot}, 0) = 1`.mapWith(Boolean),
  firstQuestion: sql<
    string | null
  >`(SELECT m.content FROM chat_messages m WHERE m.session_id = ${chatSessions.id} AND m.role = 'user' ORDER BY m.seq LIMIT 1)`,
  refusedTurns: answerCount('refused'),
  failedTurns: answerCount('error'),
  reviewedAt: chatSessions.reviewedAt,
  ownerNote: chatSessions.ownerNote,
};

export class D1ConversationLog implements ConversationLog {
  constructor(private readonly db: Database) {}

  async list(filter: ConversationFilter, page: number): Promise<ConversationPage> {
    const condition = conversationCondition(this.db, filter);
    const offset = page * PAGE_SIZE;
    const [conversations, [{ total }]] = await Promise.all([
      this.summaries()
        .where(condition)
        .orderBy(desc(lastActivity), desc(chatSessions.createdAt))
        .limit(PAGE_SIZE)
        .offset(offset),
      this.db
        .select({ total: count() })
        .from(chatSessions)
        .leftJoin(visitors, eq(visitors.token, chatSessions.visitorToken))
        .where(condition),
    ]);
    return { conversations, total, hasMore: offset + conversations.length < total };
  }

  async find(id: string): Promise<Conversation | undefined> {
    const summary: ConversationSummary | undefined = await this.summaries()
      .where(eq(chatSessions.id, id))
      .get();
    if (!summary) {
      return undefined;
    }
    const messages = await this.db
      .select({
        seq: chatMessages.seq,
        role: chatMessages.role,
        content: chatMessages.content,
        status: chatMessages.status,
        modelUsed: chatMessages.modelUsed,
        latencyMs: chatMessages.latencyMs,
        error: chatMessages.error,
        createdAt: chatMessages.createdAt,
      })
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, id))
      .orderBy(asc(chatMessages.seq));
    return { ...summary, messages };
  }

  async review(id: string, { reviewed, note }: OwnerReview): Promise<boolean> {
    const result = await this.db
      .update(chatSessions)
      .set({ reviewedAt: reviewed ? isoNow : null, ownerNote: note })
      .where(eq(chatSessions.id, id));
    return result.meta.changes === 1;
  }

  private summaries() {
    return this.db
      .select(summaryColumns)
      .from(chatSessions)
      .leftJoin(visitors, eq(visitors.token, chatSessions.visitorToken))
      .$dynamic();
  }
}
