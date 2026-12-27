import { z } from 'zod';
import { applicationDraftSchema, applicationPatchSchema } from '../applications/application';
import { trackerNoteSchema } from '../applications/trackerNote';

const submittedFields = z.record(z.string(), z.string());

const splitThreadIds = (value: string): string[] => value.split(/[\s,]+/).filter(Boolean);

const REQUIRED_FIELDS = ['company', 'role', 'status'];

const cellValue = ([field, value]: [string, string]): [string, unknown] => {
  if (field === 'threadIds') {
    return [field, splitThreadIds(value)];
  }
  return [field, REQUIRED_FIELDS.includes(field) ? value : value.trim() || null];
};

export const cellEdit = submittedFields
  .transform((fields) => Object.fromEntries(Object.entries(fields).map(cellValue)))
  .pipe(applicationPatchSchema.strict());

export const newApplicationForm = submittedFields
  .transform(({ allowDuplicate, ...fields }): unknown => ({
    allowDuplicate: allowDuplicate === 'on',
    draft: {
      ...Object.fromEntries(Object.entries(fields).filter(([, value]) => value.trim() !== '')),
      ...(fields.appliedOn ? { lastActivityOn: fields.appliedOn } : {}),
    },
  }))
  .pipe(z.object({ allowDuplicate: z.boolean(), draft: applicationDraftSchema.strict() }));

export const rowIdParam = z.coerce.number().int().positive();

export const historyQuery = z.object({ application: rowIdParam.optional().catch(undefined) });

export const notesForm = z.object({ content: trackerNoteSchema });
