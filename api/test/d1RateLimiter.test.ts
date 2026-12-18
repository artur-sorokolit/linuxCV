import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { createDb } from '../src/infrastructure/db/createDb';
import { D1RateLimiter } from '../src/infrastructure/db/d1RateLimiter';

const limiter = () => new D1RateLimiter(createDb(env));
const window = (key: string) => ({ bucket: 'chat', key, limit: 3, windowSeconds: 300 });

describe('D1RateLimiter', () => {
  it('allows up to the limit within the window, then refuses', async () => {
    const key = crypto.randomUUID();
    const decisions: boolean[] = [];

    for (let attempt = 0; attempt < 4; attempt += 1) {
      decisions.push(await limiter().allow(window(key)));
    }

    expect(decisions).toEqual([true, true, true, false]);
  });

  it('keeps the limit exact under parallel requests', async () => {
    const key = crypto.randomUUID();

    const decisions = await Promise.all(
      Array.from({ length: 10 }, () => limiter().allow(window(key)))
    );

    expect(decisions.filter(Boolean)).toHaveLength(3);
  });

  it('counts each key and bucket separately', async () => {
    const key = crypto.randomUUID();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await limiter().allow(window(key));
    }

    expect(await limiter().allow(window(crypto.randomUUID()))).toBe(true);
    expect(await limiter().allow({ ...window(key), bucket: 'other' })).toBe(true);
  });

  it('forgets events older than the window', async () => {
    const key = crypto.randomUUID();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await limiter().allow(window(key));
    }
    await env.DB.prepare(
      "UPDATE rate_events SET created_at = '2020-01-01T00:00:00.000Z' WHERE key = ?"
    )
      .bind(key)
      .run();

    expect(await limiter().allow(window(key))).toBe(true);
  });

  it('deletes events older than a cutoff', async () => {
    const key = crypto.randomUUID();
    await limiter().allow(window(key));
    await env.DB.prepare(
      "UPDATE rate_events SET created_at = '2020-01-01T00:00:00.000Z' WHERE key = ?"
    )
      .bind(key)
      .run();

    expect(await limiter().purgeOlderThan(86400)).toBeGreaterThanOrEqual(1);
  });
});
