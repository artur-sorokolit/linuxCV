import pg from 'pg';
import { type LegacyData, legacyDataSchema } from './legacyRows';

const LEGACY_QUERIES = {
  visitors: 'SELECT * FROM visitors ORDER BY first_seen, token',
  chatSessions: 'SELECT * FROM chat_sessions ORDER BY created_at, id',
  chatMessages: 'SELECT * FROM chat_messages ORDER BY session_id, seq',
  contacts: 'SELECT * FROM contacts ORDER BY id',
  webVitals: 'SELECT * FROM web_vitals ORDER BY id',
} satisfies Record<keyof LegacyData, string>;

const readTables = (client: pg.Client) =>
  Object.entries(LEGACY_QUERIES).reduce<Promise<Record<string, unknown[]>>>(
    async (done, [name, query]) => ({ ...(await done), [name]: (await client.query(query)).rows }),
    Promise.resolve({})
  );

export const readLegacyData = async (connectionString: string): Promise<LegacyData> => {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const tables = await readTables(client);
    await client.query('COMMIT');
    return legacyDataSchema.parse(tables);
  } finally {
    await client.end();
  }
};
