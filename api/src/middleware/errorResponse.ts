import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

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

const hasStatusAndCode = (error: unknown): error is Failure =>
  error instanceof Error &&
  typeof (error as Partial<Failure>).status === 'number' &&
  typeof (error as Partial<Failure>).code === 'string';

const failureOf = (error: unknown): Failure => {
  if (hasStatusAndCode(error)) {
    return error;
  }
  if (error instanceof HTTPException) {
    return {
      status: error.status as ContentfulStatusCode,
      code: 'BAD_REQUEST',
      message: error.message,
    };
  }
  return { status: 500, code: 'INTERNAL_ERROR', message: GENERIC_MESSAGE };
};

const reasonOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const errorResponse = (error: unknown): ErrorResponse => {
  const failure = failureOf(error);
  const isServerFault = failure.status >= 500;

  console.error(`[Error ${failure.status}]:`, reasonOf(error));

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
