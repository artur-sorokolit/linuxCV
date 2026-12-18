import { sql } from 'drizzle-orm';
import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const isoNow = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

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
    message: text('message').notNull(),
    ipHash: text('ip_hash').notNull(),
  },
  (table) => [index('idx_contacts_ip_hash_created_at').on(table.ipHash, table.createdAt)]
);
