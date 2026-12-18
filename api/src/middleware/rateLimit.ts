import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../appEnv';
import { httpError } from '../httpError';
import { createDb } from '../infrastructure/db/createDb';
import { D1RateLimiter } from '../infrastructure/db/d1RateLimiter';

export interface RatePolicy {
  bucket: string;
  limit: number;
  windowSeconds: number;
  message: string;
}

export const rateLimit = ({ bucket, limit, windowSeconds, message }: RatePolicy) =>
  defineMiddleware<AppEnv>(async (c, next) => {
    const allowed = await new D1RateLimiter(createDb(c.env)).allow({
      bucket,
      key: c.var.clientIpHash,
      limit,
      windowSeconds,
    });
    if (!allowed) {
      throw httpError(429, 'RATE_LIMITED', message);
    }
    await next();
  });
