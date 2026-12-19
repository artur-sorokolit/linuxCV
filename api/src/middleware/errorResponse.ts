import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { isHttpError } from '../httpError';
import { log } from '../log';

const GENERIC_MESSAGE = 'Internal Server Error';

export interface ErrorBody {
  success: false;
  error: { message: string; code: string };
}

export interface ErrorResponse {
  status: ContentfulStatusCode;
  body: ErrorBody;
}

interface Failure {
  status: ContentfulStatusCode;
  code: string;
  message: string;
}

const STATUSES_WITHOUT_BODY = new Set([101, 204, 205, 304]);
const TIMEOUT_NAMES = new Set(['AbortError', 'TimeoutError']);

const canCarryBody = (status: number): status is ContentfulStatusCode =>
  status >= 200 && status <= 599 && !STATUSES_WITHOUT_BODY.has(status);

const failureOf = (error: unknown): Failure => {
  if (isHttpError(error) && canCarryBody(error.status)) {
    return { status: error.status, code: error.code, message: error.message };
  }
  if (error instanceof HTTPException) {
    return { status: error.status, code: 'BAD_REQUEST', message: error.message };
  }
  if (error instanceof Error && TIMEOUT_NAMES.has(error.name)) {
    return { status: 504, code: 'MODEL_TIMEOUT', message: GENERIC_MESSAGE };
  }
  return { status: 500, code: 'INTERNAL_ERROR', message: GENERIC_MESSAGE };
};

export const errorResponse = (error: unknown): ErrorResponse => {
  const failure = failureOf(error);
  const isServerFault = failure.status >= 500;

  if (isServerFault) {
    log.error('request.failed', error, { status: failure.status });
  } else {
    log.warn('request.rejected', {
      status: failure.status,
      code: failure.code,
      message: failure.message,
    });
  }

  return {
    status: failure.status,
    body: {
      success: false,
      error: {
        message: isServerFault ? GENERIC_MESSAGE : failure.message || GENERIC_MESSAGE,
        code: failure.code,
      },
    },
  };
};
