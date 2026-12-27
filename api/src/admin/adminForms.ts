import { z } from 'zod';
import { ACTIVITY_PERIODS, ANSWER_PROBLEMS, VISITOR_KINDS } from '../ports/conversationLog';
import { siteSettingsSchema } from '../settings/siteSettings';

const checkbox = z
  .literal('on')
  .optional()
  .transform((value) => value === 'on');

export const sessionListQuery = z.object({
  search: z.string().trim().max(200).catch(''),
  visitors: z.enum(VISITOR_KINDS).optional().catch(undefined),
  days: z.coerce.number().pipe(z.literal(ACTIVITY_PERIODS)).optional().catch(undefined),
  answers: z.array(z.enum(ANSWER_PROBLEMS)).catch([]),
  unreviewed: checkbox.catch(false),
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
