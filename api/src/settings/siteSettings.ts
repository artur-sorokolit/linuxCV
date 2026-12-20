import { z } from 'zod';

const messageLimit = z.number().int().min(1).max(10_000);

export const siteSettingsSchema = z.object({
  chatEnabled: z.boolean(),
  chatBurstLimit: messageLimit,
  chatDailyLimit: messageLimit,
  chatRetentionDays: z.number().int().min(0).max(3650),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

export const DEFAULT_SETTINGS: SiteSettings = {
  chatEnabled: true,
  chatBurstLimit: 20,
  chatDailyLimit: 100,
  chatRetentionDays: 0,
};

const { shape } = siteSettingsSchema;

const storedSettingsSchema = z.object({
  chatEnabled: shape.chatEnabled.catch(DEFAULT_SETTINGS.chatEnabled),
  chatBurstLimit: shape.chatBurstLimit.catch(DEFAULT_SETTINGS.chatBurstLimit),
  chatDailyLimit: shape.chatDailyLimit.catch(DEFAULT_SETTINGS.chatDailyLimit),
  chatRetentionDays: shape.chatRetentionDays.catch(DEFAULT_SETTINGS.chatRetentionDays),
});

export const settingsFromStored = (stored: Record<string, unknown>): SiteSettings =>
  storedSettingsSchema.parse(stored);
