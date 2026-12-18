import { z } from 'zod';

const id = z.coerce.number().int();
const timestamp = z.date();
const optionalText = z.string().nullable();

const legacyVisitorSchema = z.object({
  token: z.string(),
  label: optionalText,
  ip_hash: optionalText,
  ua_browser: optionalText,
  ua_os: optionalText,
  is_bot: z.boolean(),
  country: optionalText,
  first_seen: timestamp,
  last_seen: timestamp,
});

const legacyChatSessionSchema = z.object({
  id: z.string(),
  visitor_token: z.string(),
  title: optionalText,
  model: optionalText,
  ip_hash: optionalText,
  message_count: z.number().int(),
  created_at: timestamp,
  last_message_at: timestamp.nullable(),
});

const legacyChatMessageSchema = z.object({
  id,
  session_id: z.string(),
  seq: z.number().int(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  status: z.enum(['ok', 'refused', 'error']).nullable(),
  model: optionalText,
  model_used: optionalText,
  error: optionalText,
  latency_ms: z.number().int().nullable(),
  created_at: timestamp,
});

const legacyContactSchema = z.object({
  id,
  name: z.string(),
  email: z.string(),
  message: z.string(),
  created_at: timestamp,
});

const legacyWebVitalSchema = z.object({
  id,
  created_at: timestamp,
  metric_id: z.string(),
  path: z.string(),
  device: z.enum(['mobile', 'desktop']),
  metric: z.string(),
  value: z.number(),
  rating: z.string(),
  navigation_type: z.string(),
});

export const legacyDataSchema = z.object({
  visitors: z.array(legacyVisitorSchema),
  chatSessions: z.array(legacyChatSessionSchema),
  chatMessages: z.array(legacyChatMessageSchema),
  contacts: z.array(legacyContactSchema),
  webVitals: z.array(legacyWebVitalSchema),
});

export type LegacyData = z.output<typeof legacyDataSchema>;
export type LegacyVisitor = LegacyData['visitors'][number];
export type LegacyChatSession = LegacyData['chatSessions'][number];
export type LegacyChatMessage = LegacyData['chatMessages'][number];
export type LegacyContact = LegacyData['contacts'][number];
export type LegacyWebVital = LegacyData['webVitals'][number];
