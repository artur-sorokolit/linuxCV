import { drizzle } from 'drizzle-orm/d1';
import * as schema from './schema';

export const createDb = (env: Pick<Env, 'DB'>) => drizzle(env.DB, { schema });

export type Database = ReturnType<typeof createDb>;
