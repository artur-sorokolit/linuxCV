import { sql } from 'drizzle-orm';
import type { AnySQLiteColumn } from 'drizzle-orm/sqlite-core';

export const incoming = (column: AnySQLiteColumn) => sql`excluded.${sql.identifier(column.name)}`;

export const incomingOrKnown = (column: AnySQLiteColumn) =>
  sql`COALESCE(${incoming(column)}, ${column})`;
