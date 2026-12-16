import express, { Router } from 'express';
import { recordVitals } from '../controllers/vitals.controller';
import { validate } from '../middleware/validate';
import { vitalsLimiter } from '../middleware/rateLimiters';
import { vitalsBeaconSchema } from '../validation/vitals.schema';

const MAX_BEACON_SIZE = '4kb';

const router = Router();

router.post(
  '/',
  vitalsLimiter,
  express.text({ type: 'text/plain', limit: MAX_BEACON_SIZE }),
  validate(vitalsBeaconSchema),
  recordVitals
);

export default router;
