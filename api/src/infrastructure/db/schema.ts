import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';
import type { TrackedPatch } from '../../ports/applicationRepository';
import { APPLICATION_SOURCES, APPLICATION_STATUSES } from '../../applications/applicationOptions';
import { isoNow } from './sqlTime';

export const webVitals = sqliteTable(
  'web_vitals',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    createdAt: text('created_at').notNull().default(isoNow),
    metricId: text('metric_id').notNull().unique(),
    path: text('path').notNull(),
    device: text('device', { enum: ['mobile', 'desktop'] }).notNull(),
    metric: text('metric').notNull(),
    value: real('value').notNull(),
    rating: text('rating').notNull(),
    navigationType: text('navigation_type').notNull(),
  },
  (table) => [index('idx_web_vitals_created_at').on(table.createdAt)]
);

export const contacts = sqliteTable(
  'contacts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    createdAt: text('created_at').notNull().default(isoNow),
    name: text('name').notNull(),
    email: text('email').notNull(),
    subject: text('subject'),
    message: text('message').notNull(),
    ipHash: text('ip_hash').notNull(),
    deliveryStatus: text('delivery_status', { enum: ['pending', 'sent', 'failed'] })
      .notNull()
      .default('pending'),
    deliveryError: text('delivery_error'),
  },
  (table) => [index('idx_contacts_ip_hash_created_at').on(table.ipHash, table.createdAt)]
);

export const visitors = sqliteTable(
  'visitors',
  {
    token: text('token').primaryKey(),
    ipHash: text('ip_hash'),
    uaBrowser: text('ua_browser'),
    uaOs: text('ua_os'),
    isBot: integer('is_bot', { mode: 'boolean' }).notNull().default(false),
    country: text('country'),
    note: text('note'),
    firstSeen: text('first_seen').notNull().default(isoNow),
    lastSeen: text('last_seen').notNull().default(isoNow),
  },
  (table) => [index('idx_visitors_ip_hash').on(table.ipHash)]
);

export const chatSessions = sqliteTable(
  'chat_sessions',
  {
    id: text('id').primaryKey(),
    visitorToken: text('visitor_token')
      .notNull()
      .references(() => visitors.token, { onDelete: 'cascade' }),
    title: text('title'),
    model: text('model'),
    ipHash: text('ip_hash'),
    messageCount: integer('message_count').notNull().default(0),
    createdAt: text('created_at').notNull().default(isoNow),
    lastMessageAt: text('last_message_at'),
    reviewedAt: text('reviewed_at'),
    ownerNote: text('owner_note'),
  },
  (table) => [
    index('idx_chat_sessions_visitor').on(table.visitorToken, table.lastMessageAt),
    index('idx_chat_sessions_last_message').on(table.lastMessageAt),
  ]
);

export const chatMessages = sqliteTable(
  'chat_messages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sessionId: text('session_id')
      .notNull()
      .references(() => chatSessions.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    role: text('role', { enum: ['user', 'assistant'] }).notNull(),
    content: text('content').notNull(),
    status: text('status', { enum: ['ok', 'refused', 'error'] }),
    model: text('model'),
    modelUsed: text('model_used'),
    error: text('error'),
    latencyMs: integer('latency_ms'),
    createdAt: text('created_at').notNull().default(isoNow),
  },
  (table) => [
    uniqueIndex('uq_chat_messages_session_seq').on(table.sessionId, table.seq),
    index('idx_chat_messages_created_at').on(table.createdAt),
    check(
      'chk_chat_messages_outcome',
      sql`(${table.role} = 'user' AND ${table.status} IS NULL) OR (${table.role} = 'assistant' AND ${table.status} IS NOT NULL AND ${table.status} IN ('ok', 'refused', 'error'))`
    ),
  ]
);

export const rateEvents = sqliteTable(
  'rate_events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    bucket: text('bucket').notNull(),
    key: text('key').notNull(),
    createdAt: text('created_at').notNull().default(isoNow),
  },
  (table) => [
    index('idx_rate_events_bucket_key_created_at').on(table.bucket, table.key, table.createdAt),
    index('idx_rate_events_created_at').on(table.createdAt),
  ]
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value', { mode: 'json' }).notNull(),
  updatedAt: text('updated_at').notNull().default(isoNow),
});

export const answerCache = sqliteTable('answer_cache', {
  key: text('key').primaryKey(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  modelUsed: text('model_used').notNull(),
  createdAt: text('created_at').notNull().default(isoNow),
});

export const applications = sqliteTable(
  'applications',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    company: text('company').notNull(),
    role: text('role').notNull(),
    status: text('status', { enum: APPLICATION_STATUSES }).notNull(),
    appliedOn: text('applied_on'),
    lastActivityOn: text('last_activity_on'),
    nextStep: text('next_step'),
    source: text('source', { enum: APPLICATION_SOURCES }),
    gmailUrl: text('gmail_url'),
    notes: text('notes'),
    threadIds: text('thread_ids', { mode: 'json' }).$type<string[]>().notNull(),
    createdAt: text('created_at').notNull().default(isoNow),
    updatedAt: text('updated_at').notNull().default(isoNow),
    archivedAt: text('archived_at'),
  },
  (table) => [index('idx_applications_last_activity').on(table.lastActivityOn)]
);

export const applicationChanges = sqliteTable(
  'application_changes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    applicationId: integer('application_id')
      .notNull()
      .references(() => applications.id, { onDelete: 'cascade' }),
    createdAt: text('created_at').notNull().default(isoNow),
    authorEmail: text('author_email').notNull(),
    channel: text('channel', { enum: ['web', 'claude'] }).notNull(),
    before: text('before', { mode: 'json' }).$type<TrackedPatch>(),
    after: text('after', { mode: 'json' }).$type<TrackedPatch>().notNull(),
  },
  (table) => [index('idx_application_changes_application').on(table.applicationId)]
);

export const trackerNotes = sqliteTable('tracker_notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  createdAt: text('created_at').notNull().default(isoNow),
  authorEmail: text('author_email').notNull(),
  channel: text('channel', { enum: ['web', 'claude'] }).notNull(),
  content: text('content').notNull(),
});
