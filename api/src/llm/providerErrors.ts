import { httpError, isHttpError } from '../httpError';
import { UpstreamError, upstreamErrorMessage } from './openrouterApi';

const INVALID_API_KEY = 'AUTH_ERROR';

export const isInvalidApiKey = (error: unknown): boolean =>
  isHttpError(error) && error.code === INVALID_API_KEY;

export const freeModelsBusyError = () =>
  httpError(
    429,
    'RATE_LIMIT_EXCEEDED',
    'The free models are all busy right now. Please try again in a moment.'
  );

export const toProviderError = (error: unknown): unknown => {
  if (!(error instanceof UpstreamError)) {
    return error;
  }
  if (error.status === 401) {
    return httpError(
      401,
      INVALID_API_KEY,
      'Invalid API Key. Please check your OpenRouter configuration.'
    );
  }
  const upstreamMessage = upstreamErrorMessage(error.data);
  return error.status !== 429 && upstreamMessage
    ? new Error(`OpenRouter Error: ${upstreamMessage}`)
    : error;
};
