import { Hono } from 'hono';
import type { AppEnv } from '../appEnv';
import { createDb } from '../infrastructure/db/createDb';
import { isDatabaseReachable } from '../infrastructure/db/databaseHealth';

export const healthRoutes = new Hono<AppEnv>().get('/', async (c) =>
  (await isDatabaseReachable(createDb(c.env)))
    ? c.json({ status: 'ok' })
    : c.json({ status: 'unavailable' }, 503)
);
