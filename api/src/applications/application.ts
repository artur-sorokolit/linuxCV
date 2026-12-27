import { z } from 'zod';
import { APPLICATION_SOURCES, APPLICATION_STATUSES, FIELD_LIMITS } from './applicationOptions';

const requiredText = (max: number) => z.string().trim().min(1, 'cannot be empty').max(max);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .overwrite((value) => value || null);

const threadId = z.string().regex(/^[0-9a-f]{10,32}$/, 'A Gmail thread id is a hex string');

export const threadIdsSchema = z
  .array(threadId)
  .max(50)
  .overwrite((ids) => [...new Set(ids)]);

const applicationFields = z.object({
  company: requiredText(FIELD_LIMITS.company),
  role: requiredText(FIELD_LIMITS.role),
  status: z.enum(APPLICATION_STATUSES),
  appliedOn: z.iso.date().nullable(),
  lastActivityOn: z.iso.date().nullable(),
  nextStep: optionalText(FIELD_LIMITS.nextStep),
  source: z.enum(APPLICATION_SOURCES).nullable(),
  gmailUrl: z.url({ protocol: /^https$/, hostname: /^mail\.google\.com$/ }).nullable(),
  notes: optionalText(FIELD_LIMITS.notes),
  threadIds: threadIdsSchema,
});

export type ApplicationFields = z.output<typeof applicationFields>;

export const applicationDraftSchema = applicationFields.extend({
  status: applicationFields.shape.status.default('Applied'),
  appliedOn: applicationFields.shape.appliedOn.default(null),
  lastActivityOn: applicationFields.shape.lastActivityOn.default(null),
  nextStep: applicationFields.shape.nextStep.default(null),
  source: applicationFields.shape.source.default(null),
  gmailUrl: applicationFields.shape.gmailUrl.default(null),
  notes: applicationFields.shape.notes.default(null),
  threadIds: applicationFields.shape.threadIds.default([]),
});

export const applicationPatchSchema = applicationFields.partial();

export type ApplicationPatch = z.output<typeof applicationPatchSchema>;

export interface Application extends ApplicationFields {
  id: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}
