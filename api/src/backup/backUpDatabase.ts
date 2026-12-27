import { takeSnapshot } from './takeSnapshot';

export interface BackupBindings {
  DB: D1Database;
  BACKUPS: R2Bucket;
}

export const backUpDatabase = async (
  { DB, BACKUPS }: BackupBindings,
  now: Date
): Promise<'saved' | 'exists'> => {
  const key = `database/${now.toISOString().slice(0, 10)}.json`;
  if (await BACKUPS.head(key)) {
    return 'exists';
  }
  await BACKUPS.put(key, JSON.stringify(await takeSnapshot(DB, now)), {
    httpMetadata: { contentType: 'application/json' },
  });
  return 'saved';
};
