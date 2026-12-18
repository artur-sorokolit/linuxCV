import { randomInt } from 'node:crypto';
import { env } from './env';

type Method = 'GET' | 'POST' | 'OPTIONS';

export interface ApiCall {
  method?: Method;
  json?: unknown;
  text?: string;
  visitor?: string;
  clientIp?: string;
  headers?: Record<string, string>;
}

export interface ApiResponse {
  status: number;
  headers: Headers;
  body: unknown;
}

const octet = () => randomInt(1, 255);

export const randomClientIp = (): string => `10.${octet()}.${octet()}.${octet()}`;

const payloadOf = (call: ApiCall): string | undefined =>
  call.json === undefined ? call.text : JSON.stringify(call.json);

const contentTypeOf = (call: ApiCall): Record<string, string> => {
  if (call.json !== undefined) {
    return { 'content-type': 'application/json' };
  }
  return call.text === undefined ? {} : { 'content-type': 'text/plain' };
};

const clientIpHeader = (call: ApiCall): Record<string, string> =>
  env.localTarget ? { 'cf-connecting-ip': call.clientIp ?? randomClientIp() } : {};

const headersOf = (call: ApiCall): Record<string, string> => ({
  ...clientIpHeader(call),
  ...(call.visitor === undefined ? {} : { 'x-visitor-id': call.visitor }),
  ...contentTypeOf(call),
  ...call.headers,
});

const parseBody = (raw: string): unknown => {
  if (raw === '') {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

export const request = async (path: string, call: ApiCall = {}): Promise<ApiResponse> => {
  const payload = payloadOf(call);
  const response = await fetch(`${env.baseUrl}${path}`, {
    method: call.method ?? (payload === undefined ? 'GET' : 'POST'),
    headers: headersOf(call),
    body: payload,
  });

  return {
    status: response.status,
    headers: response.headers,
    body: parseBody(await response.text()),
  };
};
