import { exports } from 'cloudflare:workers';

export const SITE_ORIGIN = 'https://artur-sorokolit.uk';

export interface TestCall {
  method?: string;
  json?: unknown;
  text?: string;
  clientIp?: string;
  headers?: Record<string, string>;
}

const payloadOf = (call: TestCall): string | undefined =>
  call.json === undefined ? call.text : JSON.stringify(call.json);

const contentTypeOf = (call: TestCall): Record<string, string> => {
  if (call.json !== undefined) {
    return { 'content-type': 'application/json' };
  }
  return call.text === undefined ? {} : { 'content-type': 'text/plain' };
};

export const request = (path: string, call: TestCall = {}): Promise<Response> => {
  const payload = payloadOf(call);
  return exports.default.fetch(`https://api.test${path}`, {
    method: call.method ?? (payload === undefined ? 'GET' : 'POST'),
    headers: {
      'cf-connecting-ip': call.clientIp ?? crypto.randomUUID(),
      ...contentTypeOf(call),
      ...call.headers,
    },
    body: payload,
  });
};
