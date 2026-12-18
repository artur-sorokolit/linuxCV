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

const vitalsLimit = rateLimit({
  bucket: 'vitals',
  limit: 30,
  windowSeconds: 60,
  message: 'Too many measurements. Please try again later.',
});

export const vitalsRoutes = new Hono<AppEnv>().post(
  '/',
  bodyLimit(MAX_BEACON_BYTES),
  vitalsLimit,
  async (c) => {
    const beacon = parseInput(vitalsBeaconSchema, await c.req.text());
    await new VitalsService(new D1VitalsRepository(createDb(c.env))).record(beacon);
    return c.body(null, 204);
  }
);
