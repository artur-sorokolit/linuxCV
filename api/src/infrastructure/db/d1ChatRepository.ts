import { sql } from 'drizzle-orm';
import type {
  ChatMessage,
  ChatSession,
  StoredMessage,
  TurnStatus,
  VisitorFootprint,
} from '../../chat/chatTypes';
import type { ChatRepository, ChatTurn, NewSession } from '../../ports/chatRepository';
import type { Database } from './createDb';

const ISO_NOW = sql.raw(`strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`);

const SESSION_COLUMNS = sql.raw(
  `id, COALESCE(title, '') AS title, COALESCE(model, '') AS model, message_count, created_at, last_message_at`
);

const MESSAGES_WITH_OUTCOME = sql.raw(`
  SELECT m.seq, m.role, m.content, COALESCE(m.status, a.status) AS status
  FROM chat_messages m
  LEFT JOIN chat_messages a
    ON m.role = 'user' AND a.session_id = m.session_id AND a.seq = m.seq + 1
`);

interface MessageRow {
  role: StoredMessage['role'];
  content: string;
  status: TurnStatus;
}

export class D1ChatRepository implements ChatRepository {
  constructor(private readonly db: Database) {}

  async rememberVisitor(footprint: VisitorFootprint): Promise<void> {
    await this.db.run(sql`
      INSERT INTO visitors (token, ip_hash, ua_browser, ua_os, is_bot, country)
      VALUES (${footprint.token}, ${footprint.ipHash}, ${footprint.browser}, ${footprint.os},
              ${footprint.isBot ? 1 : 0}, ${footprint.country})
      ON CONFLICT (token) DO UPDATE SET
        ip_hash    = excluded.ip_hash,
        ua_browser = COALESCE(excluded.ua_browser, visitors.ua_browser),
        ua_os      = COALESCE(excluded.ua_os, visitors.ua_os),
        is_bot     = excluded.is_bot,
        country    = COALESCE(excluded.country, visitors.country),
        last_seen  = ${ISO_NOW}
    `);
  }

  async createSession(session: NewSession): Promise<ChatSession> {
    const created = await this.db.get<ChatSession | undefined>(sql`
      INSERT INTO chat_sessions (id, title, model, visitor_token, ip_hash)
      VALUES (${session.id}, ${session.title}, ${session.model}, ${session.visitorToken},
              ${session.ipHash})
      RETURNING ${SESSION_COLUMNS}
    `);
    if (!created) {
      throw new Error('Failed to create chat session');
    }
    return created;
  }

  async listSessions(visitorToken: string): Promise<ChatSession[]> {
    return this.db.all<ChatSession>(sql`
      SELECT ${SESSION_COLUMNS} FROM chat_sessions
      WHERE visitor_token = ${visitorToken}
      ORDER BY COALESCE(last_message_at, created_at) DESC, rowid DESC
      LIMIT 50
    `);
  }

  async findSession(sessionId: string, visitorToken: string): Promise<ChatSession | undefined> {
    return this.db.get<ChatSession | undefined>(sql`
      SELECT ${SESSION_COLUMNS} FROM chat_sessions
      WHERE id = ${sessionId} AND visitor_token = ${visitorToken}
    `);
  }

  async getConversation(sessionId: string, limit: number): Promise<StoredMessage[]> {
    const rows = await this.db.all<MessageRow>(sql`
      SELECT role, content, status FROM (${MESSAGES_WITH_OUTCOME} WHERE m.session_id = ${sessionId})
      ORDER BY seq DESC LIMIT ${limit}
    `);
    return rows.reverse();
  }

  async getModelContext(sessionId: string, limit: number): Promise<ChatMessage[]> {
    const rows = await this.db.all<Pick<MessageRow, 'role' | 'content'>>(sql`
      SELECT role, content FROM (${MESSAGES_WITH_OUTCOME} WHERE m.session_id = ${sessionId})
      WHERE status = 'ok'
      ORDER BY seq DESC LIMIT ${limit}
    `);
    return rows.reverse().map((row) => ({ role: row.role, content: row.content }));
  }

  async recordTurn(turn: ChatTurn): Promise<void> {
    const d1 = this.db.$client;
    await d1.batch([
      d1
        .prepare(
          `INSERT INTO chat_messages (session_id, seq, role, content)
           SELECT ?1, COALESCE(MAX(seq), 0) + 1, 'user', ?2
           FROM chat_messages WHERE session_id = ?1`
        )
        .bind(turn.sessionId, turn.question),
      d1
        .prepare(
          `INSERT INTO chat_messages
             (session_id, seq, role, content, status, model, model_used, error, latency_ms)
           SELECT ?1, MAX(seq) + 1, 'assistant', ?2, ?3, ?4, ?5, ?6, ?7
           FROM chat_messages WHERE session_id = ?1`
        )
        .bind(
          turn.sessionId,
          turn.answer,
          turn.status,
          turn.model,
          turn.modelUsed,
          turn.error,
          turn.latencyMs
        ),
      d1
        .prepare(
          `UPDATE chat_sessions
           SET message_count = message_count + 2,
               last_message_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?1`
        )
        .bind(turn.sessionId),
    ]);
  }

  async renameSession(sessionId: string, title: string): Promise<void> {
    await this.db.run(sql`UPDATE chat_sessions SET title = ${title} WHERE id = ${sessionId}`);
  }

  async purgeConversationsOlderThan(days: number): Promise<number> {
    const d1 = this.db.$client;
    const [removed] = await d1.batch([
      d1
        .prepare(
          `DELETE FROM chat_sessions
           WHERE COALESCE(last_message_at, created_at) <
                 strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?1)`
        )
        .bind(`-${days} days`),
      d1.prepare(
        `DELETE FROM visitors
         WHERE NOT EXISTS (SELECT 1 FROM chat_sessions s WHERE s.visitor_token = visitors.token)`
      ),
    ]);
    return removed?.meta.changes ?? 0;
  }
}
