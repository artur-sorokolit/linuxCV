import { z } from 'zod';

const rowSchema = z.record(z.string(), z.union([z.string(), z.number(), z.null()]));

export const databaseSnapshotSchema = z.object({
  createdAt: z.iso.datetime(),
  tables: z.record(z.string(), z.array(rowSchema)),
});

export type DatabaseSnapshot = z.output<typeof databaseSnapshotSchema>;
