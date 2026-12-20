import { beforeEach, describe, expect, it } from 'vitest';
import { mock, type MockProxy } from 'vitest-mock-extended';
import type { SettingsStore } from '../ports/settingsStore';
import { CachedSettings } from './cachedSettings';
import { DEFAULT_SETTINGS } from './siteSettings';

const TTL_MS = 60_000;

describe('CachedSettings', () => {
  let store: MockProxy<SettingsStore>;
  let now: number;
  let settings: CachedSettings;

  beforeEach(() => {
    store = mock<SettingsStore>();
    store.load.mockResolvedValue(DEFAULT_SETTINGS);
    now = 0;
    settings = new CachedSettings(store, TTL_MS, () => now);
  });

  it('reads the database once while the copy is fresh', async () => {
    await settings.load();
    now = TTL_MS - 1;
    await settings.load();

    expect(store.load).toHaveBeenCalledTimes(1);
  });

  it('picks up a change made elsewhere once the copy is older than a minute', async () => {
    await settings.load();
    store.load.mockResolvedValue({ ...DEFAULT_SETTINGS, chatEnabled: false });
    now = TTL_MS;

    expect(await settings.load()).toMatchObject({ chatEnabled: false });
  });

  it('retries the database on the next request when a read fails', async () => {
    store.load.mockRejectedValueOnce(new Error('d1 down'));

    await expect(settings.load()).rejects.toThrow('d1 down');
    expect(await settings.load()).toEqual(DEFAULT_SETTINGS);
  });
});
