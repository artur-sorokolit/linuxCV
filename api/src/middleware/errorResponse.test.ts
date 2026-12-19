import { beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { HTTPException } from 'hono/http-exception';
import { errorResponse } from './errorResponse';
import { httpError } from '../httpError';

describe('errorResponse', () => {
  let logError: MockInstance<typeof console.error>;

  beforeEach(() => {
    logError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  describe('when the failure is the caller fault', () => {
    it('answers with the status the error carries', () => {
      expect(
        errorResponse(httpError(404, 'SESSION_NOT_FOUND', 'Chat session not found')).status
      ).toBe(404);
    });

    it('explains what went wrong so the client can act on it', () => {
      const { body } = errorResponse(httpError(400, 'VALIDATION_ERROR', 'message: Too big'));

      expect(body).toEqual({
        success: false,
        error: { message: 'message: Too big', code: 'VALIDATION_ERROR' },
      });
    });

    it('logs it as a short warning without a stack, since nothing is broken', () => {
      const logWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      errorResponse(httpError(429, 'DAILY_LIMIT', 'Come back tomorrow.'));

      expect(logWarn).toHaveBeenCalledWith({
        event: 'request.rejected',
        status: 429,
        code: 'DAILY_LIMIT',
        message: 'Come back tomorrow.',
      });
      expect(logError).not.toHaveBeenCalled();
    });

    it('passes a rate limit through with its own code', () => {
      const { body } = errorResponse(httpError(429, 'RATE_LIMIT_EXCEEDED', 'All models are busy'));

      expect(body.error.code).toBe('RATE_LIMIT_EXCEEDED');
    });

    it('turns a framework rejection such as malformed JSON into a bad request', () => {
      const response = errorResponse(
        new HTTPException(400, { message: 'Malformed JSON in request body' })
      );

      expect(response).toEqual({
        status: 400,
        body: {
          success: false,
          error: { message: 'Malformed JSON in request body', code: 'BAD_REQUEST' },
        },
      });
    });
  });

  describe('when the failure is ours', () => {
    it('answers with a server error status', () => {
      expect(errorResponse(new Error('D1_ERROR: no such table')).status).toBe(500);
    });

    it('withholds the internal reason from the response', () => {
      const { body } = errorResponse(new Error('D1_ERROR: no such table: web_vitals'));

      expect(body.error).toEqual({ message: 'Internal Server Error', code: 'INTERNAL_ERROR' });
    });

    it('still records the real reason in the logs', () => {
      errorResponse(new Error('D1_ERROR: no such table: web_vitals'));

      expect(logError).toHaveBeenCalledWith(
        expect.objectContaining({
          event: 'request.failed',
          status: 500,
          errorMessage: 'D1_ERROR: no such table: web_vitals',
        })
      );
    });

    it('names a model that ran out of time as a timeout', () => {
      const { status, body } = errorResponse(new DOMException('aborted', 'AbortError'));

      expect(status).toBe(504);
      expect(body.error.code).toBe('MODEL_TIMEOUT');
    });

    it('copes with something thrown that is not an error', () => {
      expect(errorResponse('a bare string').status).toBe(500);
    });

    it('treats an error marked with a status that cannot carry a body as a server error', () => {
      const { status, body } = errorResponse(httpError(204, 'NO_CONTENT', 'Nothing here'));

      expect(status).toBe(500);
      expect(body.error.code).toBe('INTERNAL_ERROR');
    });
  });
});
