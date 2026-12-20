import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDb } from '../src/infrastructure/db/createDb';
import { D1SettingsStore } from '../src/infrastructure/db/d1SettingsStore';
import { DEFAULT_SETTINGS } from '../src/settings/siteSettings';

describe('D1SettingsStore', () => {
  let store: D1SettingsStore;

  beforeEach(async () => {
    await env.DB.prepare('DELETE FROM settings').run();
    store = new D1SettingsStore(createDb(env));
  });

  afterEach(async () => {
    await env.DB.prepare('DELETE FROM settings').run();
  });

  it('returns the defaults before the owner saves anything', async () => {
    expect(await store.load()).toEqual(DEFAULT_SETTINGS);
  });

  it('returns what the owner saved', async () => {
    const changed = { ...DEFAULT_SETTINGS, chatEnabled: false, chatDailyLimit: 40 };

    await store.save(changed);

    expect(await store.load()).toEqual(changed);
  });

  it('overwrites an earlier save instead of keeping both', async () => {
    await store.save({ ...DEFAULT_SETTINGS, chatBurstLimit: 5 });
    await store.save({ ...DEFAULT_SETTINGS, chatBurstLimit: 7 });

    expect((await store.load()).chatBurstLimit).toBe(7);
    const { results } = await env.DB.prepare(
      "SELECT key FROM settings WHERE key = 'chatBurstLimit'"
    ).all();
    expect(results).toHaveLength(1);
  });
});
