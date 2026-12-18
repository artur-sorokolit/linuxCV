import { getTableColumns, getTableName } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';

type SqlValue = string | number | boolean | null | undefined;

const quoteText = (text: string) => `'${text.replaceAll("'", "''")}'`;

const quoteNumber = (value: number) => {
  if (!Number.isFinite(value)) {
    throw new Error(`Cannot write ${value} as an SQL number`);
  }
  return String(value);
};

const sqlLiteral = (value: SqlValue): string => {
  if (value === null || value === undefined) {
    return 'NULL';
  }
  if (typeof value === 'boolean') {
    return value ? '1' : '0';
  }
  return typeof value === 'number' ? quoteNumber(value) : quoteText(value);
};

export const insertStatement = (table: SQLiteTable, row: Record<string, SqlValue>): string => {
  const columns = Object.entries(getTableColumns(table)).filter(([key]) => row[key] !== undefined);
  const names = columns.map(([, column]) => `"${column.name}"`).join(', ');
  const values = columns.map(([key]) => sqlLiteral(row[key])).join(', ');
  return `INSERT INTO "${getTableName(table)}" (${names}) VALUES (${values});`;
};
