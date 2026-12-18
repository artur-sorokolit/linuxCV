import type { z } from 'zod';
import { httpError, type HttpError } from '../httpError';

const describe = (issues: z.core.$ZodIssue[]): string =>
  issues.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`).join(', ');

export const validationError = (issues: z.core.$ZodIssue[]): HttpError =>
  httpError(400, 'VALIDATION_ERROR', describe(issues));

export const parseInput = <Schema extends z.ZodType>(
  schema: Schema,
  value: unknown
): z.output<Schema> => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw validationError(result.error.issues);
  }
  return result.data;
};
