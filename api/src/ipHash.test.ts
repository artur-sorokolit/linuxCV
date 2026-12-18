import { describe, expect, it } from 'vitest';
import { hashIp } from './ipHash';

const SALT = 'test-salt';

describe('hashIp', () => {
  it('matches the digest the old server stored for the same salt and address', async () => {
    expect(await hashIp(SALT, '203.0.113.7')).toBe('b54adf864884d7fd');
  });

  it('gives different addresses different hashes', async () => {
    expect(await hashIp(SALT, '203.0.113.7')).not.toBe(await hashIp(SALT, '203.0.113.8'));
  });

  it('depends on the salt', async () => {
    expect(await hashIp(SALT, '203.0.113.7')).not.toBe(await hashIp('other-salt', '203.0.113.7'));
  });

  it('handles the fallback used when no address is known', async () => {
    expect(await hashIp(SALT, 'unknown')).toMatch(/^[0-9a-f]{16}$/);
  });
});
