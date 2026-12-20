import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../appEnv';
import { httpError } from '../httpError';
import { createDb } from '../infrastructure/db/createDb';
import { D1RateLimiter } from '../infrastructure/db/d1RateLimiter';

export interface RatePolicy {
  bucket: string;
  limit: number | (() => Promise<number>);
  windowSeconds: number;
  message: string;
}

const currentLimit = (limit: RatePolicy['limit']): Promise<number> =>
  typeof limit === 'number' ? Promise.resolve(limit) : limit();

export const rateLimit = ({ bucket, limit, windowSeconds, message }: RatePolicy) =>
  defineMiddleware<AppEnv>(async (c, next) => {
    const allowed = await new D1RateLimiter(createDb(c.env)).allow({
      bucket,
      key: c.var.clientIpHash,
      limit: await currentLimit(limit),
      windowSeconds,
    });
    if (!allowed) {
      throw httpError(429, 'RATE_LIMITED', message);
    }
    await next();
  });
