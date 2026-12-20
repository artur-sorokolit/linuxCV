import { z } from 'zod';

const messageLimit = z.number().int().min(1).max(10_000);

export const siteSettingsSchema = z.object({
  chatEnabled: z.boolean().default(true),
  chatBurstLimit: messageLimit.default(20),
  chatDailyLimit: messageLimit.default(100),
  chatRetentionDays: z.number().int().min(0).max(3650).default(0),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

export const DEFAULT_SETTINGS: SiteSettings = siteSettingsSchema.parse({});
