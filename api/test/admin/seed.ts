import { env } from 'cloudflare:workers';

export interface SeedTurn {
  question: string;
  answer: string;
  status?: 'ok' | 'refused' | 'error';
  modelUsed?: string;
  latencyMs?: number;
}

export interface SeedConversation {
  title: string;
  lastMessageAt: string;
  country?: string;
  isBot?: boolean;
  turns: SeedTurn[];
}

export const seedConversation = async ({
  title,
  lastMessageAt,
  country = 'UA',
  isBot = false,
  turns,
}: SeedConversation): Promise<string> => {
  const token = crypto.randomUUID();
  const sessionId = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO visitors (token, ip_hash, ua_browser, ua_os, country, is_bot) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(token, 'abcdef0123456789', 'Firefox', 'Linux', country, Number(isBot)),
    env.DB.prepare(
      'INSERT INTO chat_sessions (id, visitor_token, title, model, message_count, created_at, last_message_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(sessionId, token, title, 'main/model', turns.length * 2, lastMessageAt, lastMessageAt),
    ...turns.flatMap((turn, index) => [
      env.DB.prepare(
        'INSERT INTO chat_messages (session_id, seq, role, content) VALUES (?, ?, ?, ?)'
      ).bind(sessionId, index * 2 + 1, 'user', turn.question),
      env.DB.prepare(
        'INSERT INTO chat_messages (session_id, seq, role, content, status, model, model_used, latency_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(
        sessionId,
        index * 2 + 2,
        'assistant',
        turn.answer,
        turn.status ?? 'ok',
        'main/model',
        turn.modelUsed ?? 'main/model',
        turn.latencyMs ?? 1200
      ),
    ]),
  ]);
  return sessionId;
};

export interface SeedContact {
  name: string;
  email: string;
  message: string;
  deliveryStatus?: 'pending' | 'sent' | 'failed';
  deliveryError?: string | null;
}

export const seedContact = async ({
  name,
  email,
  message,
  deliveryStatus = 'sent',
  deliveryError = null,
}: SeedContact): Promise<number> => {
  const row = await env.DB.prepare(
    'INSERT INTO contacts (name, email, message, ip_hash, delivery_status, delivery_error) VALUES (?, ?, ?, ?, ?, ?) RETURNING id'
  )
    .bind(name, email, message, 'abcdef0123456789', deliveryStatus, deliveryError)
    .first<{ id: number }>();
  if (!row) {
    throw new Error('contact was not seeded');
  }
  return row.id;
};

export const clearAdminData = () =>
  env.DB.batch([
    env.DB.prepare('DELETE FROM chat_sessions'),
    env.DB.prepare('DELETE FROM visitors'),
    env.DB.prepare('DELETE FROM contacts'),
    env.DB.prepare('DELETE FROM settings'),
    env.DB.prepare('DELETE FROM application_changes'),
    env.DB.prepare('DELETE FROM applications'),
    env.DB.prepare('DELETE FROM tracker_notes'),
  ]);
