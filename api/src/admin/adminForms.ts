import { z } from 'zod';
import { CONVERSATION_FILTERS } from '../ports/conversationLog';
import { siteSettingsSchema } from '../settings/siteSettings';

const checkbox = z
  .literal('on')
  .optional()
  .transform((value) => value === 'on');

export const sessionListQuery = z.object({
  filter: z.enum(CONVERSATION_FILTERS).catch('all'),
  page: z.coerce.number().int().min(0).catch(0),
});

export const sessionIdParam = z.uuid();

export const contactIdParam = z.coerce.number().int().positive();

export const reviewForm = z
  .object({
    reviewed: checkbox,
    note: z.string().max(2000).default(''),
  })
  .transform(({ reviewed, note }) => ({ reviewed, note: note.trim() || null }));

export const settingsForm = z
  .object({
    chatEnabled: checkbox,
    chatBurstLimit: z.coerce.number(),
    chatDailyLimit: z.coerce.number(),
    chatRetentionDays: z.coerce.number(),
  })
  .pipe(siteSettingsSchema);

export const describeProblems = (error: z.ZodError): string[] =>
  error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
