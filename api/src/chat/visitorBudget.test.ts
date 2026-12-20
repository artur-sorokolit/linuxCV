import { describe, expect, it } from 'vitest';
import { mock } from 'vitest-mock-extended';
import type { RateLimiter, RateWindow } from '../ports/rateLimiter';
import type { SettingsReader } from '../ports/settingsStore';
import { DEFAULT_SETTINGS, type SiteSettings } from '../settings/siteSettings';
import { VisitorBudget } from './visitorBudget';

const limiterRefusing = (refusedBucket?: string) => {
  const limiter = mock<RateLimiter>();
  limiter.allow.mockImplementation(async (window: RateWindow) => window.bucket !== refusedBucket);
  return limiter;
};

const settingsOf = (changes: Partial<SiteSettings> = {}): SettingsReader => ({
  load: async () => ({ ...DEFAULT_SETTINGS, ...changes }),
});

const budget = (limiter: RateLimiter, settings = settingsOf()) =>
  new VisitorBudget(limiter, settings);

describe('VisitorBudget', () => {
  it('lets a message through while both windows have room', async () => {
    await expect(budget(limiterRefusing()).spend('hash')).resolves.toBeUndefined();
  });

  it('counts twenty messages in five minutes and a hundred a day per address', async () => {
    const limiter = limiterRefusing();

    await budget(limiter).spend('hash');

    expect(limiter.allow.mock.calls.map(([window]) => window)).toEqual([
      { bucket: 'chat', key: 'hash', limit: 20, windowSeconds: 300 },
      { bucket: 'chat-day', key: 'hash', limit: 100, windowSeconds: 86_400 },
    ]);
  });

  it('applies the limits the owner set in the admin panel', async () => {
    const limiter = limiterRefusing();

    await budget(limiter, settingsOf({ chatBurstLimit: 5, chatDailyLimit: 30 })).spend('hash');

    expect(limiter.allow.mock.calls.map(([window]) => window.limit)).toEqual([5, 30]);
  });

  it('asks to slow down when the five minute window is full, without touching the day', async () => {
    const limiter = limiterRefusing('chat');

    await expect(budget(limiter).spend('hash')).rejects.toMatchObject({
      status: 429,
      code: 'RATE_LIMITED',
      message: 'Too many messages. Please wait a moment before sending another.',
    });
    expect(limiter.allow).toHaveBeenCalledTimes(1);
  });

  it('asks to come back tomorrow when the day is full', async () => {
    await expect(budget(limiterRefusing('chat-day')).spend('hash')).rejects.toMatchObject({
      status: 429,
      code: 'DAILY_LIMIT',
      message: 'You have reached the daily message limit. Please come back tomorrow.',
    });
  });
});
