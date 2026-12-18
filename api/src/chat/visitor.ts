import { z } from 'zod';
import { clientIp } from '../clientIp';
import { httpError } from '../httpError';
import { hashIp } from '../ipHash';
import type { VisitorFootprint } from './chatTypes';
import { summarizeUserAgent } from './userAgent';

export const VISITOR_HEADER = 'x-visitor-id';

const tokenSchema = z.uuid();

const UNKNOWN_COUNTRY = 'XX';

export const requireVisitorToken = (headers: Headers): string => {
  const result = tokenSchema.safeParse(headers.get(VISITOR_HEADER));
  if (!result.success) {
    throw httpError(400, 'VISITOR_ID_REQUIRED', `A valid ${VISITOR_HEADER} header is required`);
  }
  return result.data;
};

const countryOf = (request: Request): string | null => {
  const raw = request.cf?.country ?? request.headers.get('cf-ipcountry');
  if (typeof raw !== 'string' || raw === '' || raw.toUpperCase() === UNKNOWN_COUNTRY) {
    return null;
  }
  return raw.toUpperCase().slice(0, 2);
};

export const visitorFootprint = async (
  request: Request,
  ipHashSalt: string
): Promise<VisitorFootprint> => {
  const token = requireVisitorToken(request.headers);
  const { browser, os, isBot } = summarizeUserAgent(request.headers.get('user-agent') ?? undefined);
  return {
    token,
    ipHash: await hashIp(ipHashSalt, clientIp(request.headers)),
    browser,
    os,
    isBot,
    country: countryOf(request),
  };
};
