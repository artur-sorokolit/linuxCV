import { createExecutionContext } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { sign } from 'hono/jwt';
import type { HonoJsonWebKey } from 'hono/utils/jwt/jws';
import { createAdminApp } from '../../src/admin/adminApp';

export const OWNER_EMAIL = 'owner@example.com';
export const GUEST_EMAIL = 'guest@example.com';
export const TEAM_DOMAIN = 'team.cloudflareaccess.com';
export const AUDIENCE = 'admin-app-audience';
export const ADMIN_ORIGIN = 'https://admin.test';

const KEY_ID = 'test-key';
const HOUR_SECONDS = 60 * 60;

const keyPair = await crypto.subtle.generateKey(
  {
    name: 'RSASSA-PKCS1-v1_5',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256',
  },
  true,
  ['sign', 'verify']
);
if (!('privateKey' in keyPair)) {
  throw new Error('RSA key generation must return a key pair');
}
const { privateKey, publicKey } = keyPair;

const exportJwk = async (key: CryptoKey): Promise<HonoJsonWebKey> => {
  const exported = await crypto.subtle.exportKey('jwk', key);
  if (exported instanceof ArrayBuffer) {
    throw new Error('JWK export must return a JSON key');
  }
  return { ...exported, kty: 'RSA', kid: KEY_ID, alg: 'RS256' };
};

const signingKey = await exportJwk(privateKey);
const verifyingKey = await exportJwk(publicKey);

export const adminEnv = {
  ...env,
  ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
  ACCESS_AUD: AUDIENCE,
  ADMIN_EMAIL: OWNER_EMAIL,
  ADMIN_GUEST_EMAILS: `${GUEST_EMAIL}, second.guest@example.com`,
};

export const adminApp = createAdminApp({ accessKeys: { load: async () => [verifyingKey] } });

export interface AccessClaims {
  email?: string;
  aud?: string | string[];
  iss?: string;
  exp?: number;
}

export const accessToken = (claims: AccessClaims = {}): Promise<string> => {
  const now = Math.floor(Date.now() / 1000);
  return sign(
    {
      email: OWNER_EMAIL,
      aud: [AUDIENCE],
      iss: `https://${TEAM_DOMAIN}`,
      iat: now,
      nbf: now,
      exp: now + HOUR_SECONDS,
      ...claims,
    },
    signingKey
  );
};

export interface AdminCall {
  method?: string;
  form?: Record<string, string>;
  json?: unknown;
  token?: string | null;
  headers?: Record<string, string>;
}

export const adminRequest = async (path: string, call: AdminCall = {}): Promise<Response> => {
  const token = call.token === undefined ? await accessToken() : call.token;
  const json = call.json === undefined ? undefined : JSON.stringify(call.json);
  const body = call.form ? new URLSearchParams(call.form) : json;
  return adminApp.fetch(
    new Request(`${ADMIN_ORIGIN}${path}`, {
      method: call.method ?? (body ? 'POST' : 'GET'),
      headers: {
        ...(token ? { 'cf-access-jwt-assertion': token } : {}),
        ...(body ? { origin: ADMIN_ORIGIN, 'sec-fetch-site': 'same-origin' } : {}),
        ...(json ? { 'content-type': 'application/json' } : {}),
        ...call.headers,
      },
      body,
      redirect: 'manual',
    }),
    adminEnv,
    createExecutionContext()
  );
};
