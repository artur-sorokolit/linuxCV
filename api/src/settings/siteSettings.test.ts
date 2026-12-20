import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, settingsFromStored, siteSettingsSchema } from './siteSettings';

describe('site settings', () => {
  it('keeps chat open with twenty messages per five minutes, a hundred a day and no expiry by default', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      chatEnabled: true,
      chatBurstLimit: 20,
      chatDailyLimit: 100,
      chatRetentionDays: 0,
    });
  });

  it('fills every setting the owner has not changed with its default', () => {
    expect(settingsFromStored({ chatDailyLimit: 30 })).toEqual({
      ...DEFAULT_SETTINGS,
      chatDailyLimit: 30,
    });
  });

  it('ignores stored keys that are no longer settings', () => {
    expect(settingsFromStored({ retiredSetting: 'x' })).toEqual(DEFAULT_SETTINGS);
  });

  it('falls back to the default for a stored value that breaks the rules and keeps the rest', () => {
    expect(settingsFromStored({ chatDailyLimit: -5, chatBurstLimit: 7 })).toEqual({
      ...DEFAULT_SETTINGS,
      chatBurstLimit: 7,
    });
  });

  it.each([
    ['a limit of zero', { chatBurstLimit: 0 }],
    ['a fractional limit', { chatDailyLimit: 2.5 }],
    ['a negative retention', { chatRetentionDays: -1 }],
    ['a switch that is not on or off', { chatEnabled: 'yes' }],
  ])('rejects %s', (_case, input) => {
    expect(siteSettingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...input }).success).toBe(false);
  });
});
