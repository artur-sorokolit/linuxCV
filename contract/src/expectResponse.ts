import { expect } from 'vitest';
import type { z } from 'zod';
import type { ApiResponse } from './http';

export const expectResponse = <Schema extends z.ZodType>(
  response: ApiResponse,
  status: number,
  schema: Schema
): z.infer<Schema> => {
  expect(response.status, JSON.stringify(response.body)).toBe(status);
  return schema.parse(response.body);
};
