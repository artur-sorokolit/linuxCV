import { defineMiddleware } from 'hono/handler';
import { verifyWithJwks } from 'hono/jwt';
import { httpError } from '../../httpError';
import { loadAdminConfig, type AdminConfig } from '../adminConfig';
import type { AdminEnv } from '../adminEnv';
import type { AccessKeys } from './accessKeys';

const ACCESS_TOKEN_HEADER = 'cf-access-jwt-assertion';

const signedInEmail = async (
  token: string,
  keys: AccessKeys,
  { accessTeamDomain, accessAudience }: AdminConfig
): Promise<string | undefined> => {
  try {
    const payload = await verifyWithJwks(token, {
      keys: await keys.load(accessTeamDomain),
      allowedAlgorithms: ['RS256'],
      verification: { iss: `https://${accessTeamDomain}`, aud: accessAudience },
    });
    return typeof payload.email === 'string' ? payload.email.toLowerCase() : undefined;
  } catch {
    return undefined;
  }
};

export const accessGuard = (keys: AccessKeys) =>
  defineMiddleware<AdminEnv>(async (c, next) => {
    const config = loadAdminConfig(c.env);
    const token = c.req.header(ACCESS_TOKEN_HEADER);
    const email = token ? await signedInEmail(token, keys, config) : undefined;
    if (!email || !config.allowedEmails.includes(email)) {
      throw httpError(403, 'FORBIDDEN', 'Sign in through Cloudflare Access with an invited email.');
    }
    c.set('signedInEmail', email);
    await next();
  });
