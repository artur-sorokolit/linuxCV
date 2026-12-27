import type { DatabaseSnapshot } from './databaseSnapshot';

const literal = (value: string | number | null): string => {
  if (value === null) {
    return 'NULL';
  }
  return typeof value === 'number' ? String(value) : `'${value.replaceAll("'", "''")}'`;
};

export const restoreSql = ({ tables }: Pick<DatabaseSnapshot, 'tables'>): string[] =>
  Object.entries(tables).flatMap(([table, rows]) =>
    rows.map((row) => {
      const columns = Object.keys(row).map((column) => `"${column}"`);
      const values = Object.values(row).map(literal);
      return `INSERT INTO "${table}" (${columns.join(', ')}) VALUES (${values.join(', ')})`;
    })
  );
