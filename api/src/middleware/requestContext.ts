import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../appEnv';
import { clientIp } from '../clientIp';
import { loadConfig } from '../config';
import { hashIp } from '../ipHash';

export const requestContext = defineMiddleware<AppEnv>(async (c, next) => {
  const config = loadConfig(c.env);
  c.set('config', config);
  c.set('clientIpHash', await hashIp(config.ipHashSalt, clientIp(c.req.raw.headers)));
  await next();
});
