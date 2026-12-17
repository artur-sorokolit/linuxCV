import { describe, it, expect, vi } from 'vitest';
import { createLogger, type LogSink } from './logger';

const sinkSpy = (): LogSink => ({ warn: vi.fn(), error: vi.fn() });

describe('error logger', () => {
  it('writes a problem straight away once the log tool is ready', () => {
    const logger = createLogger();
    const sink = sinkSpy();
    logger.attach(sink);

    logger.error('chat request failed', { model_id: 'free' });

    expect(sink.error).toHaveBeenCalledWith('chat request failed', { model_id: 'free' });
  });

  it('keeps problems that happen before the tool loads and writes them once', () => {
    const logger = createLogger();
    const sink = sinkSpy();

    logger.warn('contact form rejected by server', { status_code: 429 });
    logger.attach(sink);
    logger.attach(sink);

    expect(sink.warn).toHaveBeenCalledTimes(1);
  });
});
