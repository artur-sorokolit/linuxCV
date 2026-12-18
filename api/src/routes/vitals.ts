import { Hono } from 'hono';
import type { AppEnv } from '../appEnv';
import { createDb } from '../infrastructure/db/createDb';
import { D1VitalsRepository } from '../infrastructure/db/d1VitalsRepository';
import { bodyLimit } from '../middleware/bodyLimit';
import { parseInput } from '../middleware/parseInput';
import { rateLimit } from '../middleware/rateLimit';
import { VitalsService } from '../services/vitals.service';
import { vitalsBeaconSchema } from '../validation/vitals.schema';

const MAX_BEACON_BYTES = 4 * 1024;

export const vitalsRoutes = new Hono<AppEnv>().post(
  '/',
  rateLimit('VITALS_LIMIT', 'Too many reports.'),
  bodyLimit(MAX_BEACON_BYTES),
  async (c) => {
    const beacon = parseInput(vitalsBeaconSchema, await c.req.text());
    await new VitalsService(new D1VitalsRepository(createDb(c.env))).record(beacon);
    return c.body(null, 204);
  }
);
