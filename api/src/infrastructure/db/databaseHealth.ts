import { sql } from 'drizzle-orm';
import type { Database } from './createDb';

export const isDatabaseReachable = async (db: Database): Promise<boolean> => {
  try {
    await db.run(sql`SELECT 1`);
    return true;
  } catch {
    return false;
  }
};
