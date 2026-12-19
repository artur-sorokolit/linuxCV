import { describe, expect, it } from 'vitest';
import { en } from '@/i18n/messages/en';
import { ChatRequestError, describeChatError } from './chatError';

const texts = en.chat.errors;
const describeCode = (code: string, status = 0) =>
  describeChatError(new ChatRequestError(code, 'server text', status), texts);

describe('describeChatError', () => {
  it.each([
    ['NETWORK', texts.network],
    ['RATE_LIMITED', texts.rateLimited],
    ['DAILY_LIMIT', texts.dailyLimit],
    ['RATE_LIMIT_EXCEEDED', texts.modelsBusy],
    ['MODEL_TIMEOUT', texts.modelTimeout],
    ['MODEL_ERROR', texts.modelError],
    ['CHAT_UNAVAILABLE', texts.chatUnavailable],
    ['AUTH_ERROR', texts.chatUnavailable],
    ['STREAM_CUT', texts.streamCut],
    ['SESSION_NOT_FOUND', texts.sessionNotFound],
    ['VALIDATION_ERROR', texts.invalidMessage],
    ['PAYLOAD_TOO_LARGE', texts.invalidMessage],
  ])('explains %s in words the visitor understands', (code, expected) => {
    expect(describeCode(code)).toBe(expected);
  });

  it('names the HTTP status when the server is down', () => {
    expect(describeCode('SERVER_UNAVAILABLE', 503)).toBe(texts.serverUnavailable(503));
    expect(texts.serverUnavailable(503)).toContain('503');
  });

  it('shows the code of an error it does not know, so nobody has to dig in the logs', () => {
    expect(describeCode('SOMETHING_NEW')).toBe(texts.unknown('SOMETHING_NEW'));
    expect(texts.unknown('SOMETHING_NEW')).toContain('SOMETHING_NEW');
  });

  it('treats anything that is not a chat error as unknown', () => {
    expect(describeChatError(new Error('boom'), texts)).toBe(texts.unknown('UNKNOWN'));
  });

  it('explains the firewall block that used to show only "Failed to fetch"', () => {
    expect(texts.network).toMatch(/too many requests/i);
  });
});
