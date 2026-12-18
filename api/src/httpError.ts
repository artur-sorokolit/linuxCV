export interface HttpError extends Error {
  status: number;
  code: string;
}

export const httpError = (status: number, code: string, message: string): HttpError =>
  Object.assign(new Error(message), { status, code });

export const isHttpError = (error: unknown): error is HttpError =>
  error instanceof Error &&
  'status' in error &&
  typeof error.status === 'number' &&
  'code' in error &&
  typeof error.code === 'string';
