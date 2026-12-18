import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../appEnv';
import { clientIp } from '../clientIp';
import { httpError } from '../httpError';

type LimiterName = { [Key in keyof Env]: Env[Key] extends RateLimit ? Key : never }[keyof Env];

export const rateLimit = (limiter: LimiterName, message: string) =>
  defineMiddleware<AppEnv>(async (c, next) => {
    const { success } = await c.env[limiter].limit({ key: clientIp(c.req.raw.headers) });
    if (!success) {
      throw httpError(429, 'RATE_LIMITED', message);
    }
    await next();
  });
