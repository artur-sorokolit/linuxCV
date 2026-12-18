import { afterEach, describe, expect, it, vi } from 'vitest';
import { log } from './log';

describe('log', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes an informational event as one structured object', () => {
    const written = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    log.info('chat.answered', { sessionId: 'abc', model: 'nvidia/x:free' });

    expect(written).toHaveBeenCalledWith({
      event: 'chat.answered',
      sessionId: 'abc',
      model: 'nvidia/x:free',
    });
  });

  it('writes a warning with warning severity', () => {
    const written = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    log.warn('llm.model_failed', { model: 'nvidia/x:free', reason: 'timeout' });

    expect(written).toHaveBeenCalledWith({
      event: 'llm.model_failed',
      model: 'nvidia/x:free',
      reason: 'timeout',
    });
  });

  it('records the name, message and stack of a failure', () => {
    const written = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const failure = new RangeError('out of range');

    log.error('housekeeping.failed', failure, { task: 'conversations' });

    expect(written).toHaveBeenCalledWith({
      event: 'housekeeping.failed',
      task: 'conversations',
      errorName: 'RangeError',
      errorMessage: 'out of range',
      errorStack: failure.stack,
    });
  });

  it('records something thrown that is not an error as its text', () => {
    const written = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    log.error('request.failed', 'a bare string');

    expect(written).toHaveBeenCalledWith({
      event: 'request.failed',
      errorMessage: 'a bare string',
    });
  });
});
