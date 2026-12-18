import type {
  chatMessages,
  chatSessions,
  contacts,
  visitors,
  webVitals,
} from '../../src/infrastructure/db/schema';
import type {
  LegacyChatMessage,
  LegacyChatSession,
  LegacyContact,
  LegacyVisitor,
  LegacyWebVital,
} from './legacyRows';

const UNKNOWN_CONTACT_IP_HASH = 'unknown';

const isoText = (date: Date) => date.toISOString();

export const toVisitor = (row: LegacyVisitor): typeof visitors.$inferInsert => ({
  token: row.token,
  ipHash: row.ip_hash,
  uaBrowser: row.ua_browser,
  uaOs: row.ua_os,
  isBot: row.is_bot,
  country: row.country,
  note: row.label,
  firstSeen: isoText(row.first_seen),
  lastSeen: isoText(row.last_seen),
});

export const toChatSession = (row: LegacyChatSession): typeof chatSessions.$inferInsert => ({
  id: row.id,
  visitorToken: row.visitor_token,
  title: row.title,
  model: row.model,
  ipHash: row.ip_hash,
  messageCount: row.message_count,
  createdAt: isoText(row.created_at),
  lastMessageAt: row.last_message_at && isoText(row.last_message_at),
});

export const toChatMessage = (row: LegacyChatMessage): typeof chatMessages.$inferInsert => ({
  id: row.id,
  sessionId: row.session_id,
  seq: row.seq,
  role: row.role,
  content: row.content,
  status: row.role === 'assistant' ? row.status : null,
  model: row.model,
  modelUsed: row.model_used,
  error: row.error,
  latencyMs: row.latency_ms,
  createdAt: isoText(row.created_at),
});

export const toContact = (row: LegacyContact): typeof contacts.$inferInsert => ({
  id: row.id,
  name: row.name,
  email: row.email,
  message: row.message,
  ipHash: UNKNOWN_CONTACT_IP_HASH,
  createdAt: isoText(row.created_at),
});

export const toWebVital = (row: LegacyWebVital): typeof webVitals.$inferInsert => ({
  id: row.id,
  createdAt: isoText(row.created_at),
  metricId: row.metric_id,
  path: row.path,
  device: row.device,
  metric: row.metric,
  value: row.value,
  rating: row.rating,
  navigationType: row.navigation_type,
});
