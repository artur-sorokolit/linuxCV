import { UpstreamError, upstreamProviderCode } from './openrouterApi';

const SMALLEST_EPOCH_MS_TIMESTAMP = 1e12;

type RateLimitScope = 'thisModel' | 'allFreeModels';

interface RateLimitInfo {
  scope: RateLimitScope | null;
  retryAfterSeconds?: number;
}

const headerNumber = (headers: Headers, name: string): number => {
  const value = headers.get(name);
  return value === null ? Number.NaN : Number(value);
};

const readWaitSeconds = (error: UpstreamError): number | undefined => {
  const retryAfter = headerNumber(error.headers, 'retry-after');
  if (Number.isFinite(retryAfter)) {
    return retryAfter;
  }
  const reset = headerNumber(error.headers, 'x-ratelimit-reset');
  if (!Number.isFinite(reset)) {
    return undefined;
  }
  return reset >= SMALLEST_EPOCH_MS_TIMESTAMP ? (reset - Date.now()) / 1000 : reset;
};

export const readRateLimit = (error: unknown): RateLimitInfo => {
  if (!(error instanceof UpstreamError) || error.status !== 429) {
    return { scope: null };
  }
  return {
    scope: upstreamProviderCode(error.data) ? 'thisModel' : 'allFreeModels',
    retryAfterSeconds: readWaitSeconds(error),
  };
};
