import { getTableName, is } from 'drizzle-orm';
import { SQLiteTable } from 'drizzle-orm/sqlite-core';
import * as schema from '../infrastructure/db/schema';
import { databaseSnapshotSchema, type DatabaseSnapshot } from './databaseSnapshot';

const tableNames = Object.values(schema)
  .filter((entry) => is(entry, SQLiteTable))
  .map((table) => getTableName(table));

export const takeSnapshot = async (database: D1Database, now: Date): Promise<DatabaseSnapshot> => {
  const results = await database.batch(
    tableNames.map((table) => database.prepare(`SELECT * FROM "${table}"`))
  );
  return databaseSnapshotSchema.parse({
    createdAt: now.toISOString(),
    tables: Object.fromEntries(tableNames.map((table, index) => [table, results[index].results])),
  });
};
