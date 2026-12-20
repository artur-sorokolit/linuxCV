import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CloudflareAccessKeys } from './cloudflareAccessKeys';

const TEAM = 'team.cloudflareaccess.com';
const HOUR_MS = 60 * 60 * 1000;
const key = { kid: 'k1', kty: 'RSA', alg: 'RS256', n: 'abc', e: 'AQAB' };

describe('CloudflareAccessKeys', () => {
  let now: number;
  let fetcher: ReturnType<typeof vi.fn<typeof fetch>>;
  let keys: CloudflareAccessKeys;

  beforeEach(() => {
    now = 0;
    fetcher = vi.fn<typeof fetch>(async () => Response.json({ keys: [key] }));
    keys = new CloudflareAccessKeys(fetcher, HOUR_MS, () => now);
  });

  it('downloads the signing keys of the Access team', async () => {
    expect(await keys.load(TEAM)).toEqual([key]);
    expect(fetcher).toHaveBeenCalledWith(`https://${TEAM}/cdn-cgi/access/certs`);
  });

  it('reuses the keys for an hour', async () => {
    await keys.load(TEAM);
    now = HOUR_MS - 1;
    await keys.load(TEAM);

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('downloads them again after an hour to follow key rotation', async () => {
    await keys.load(TEAM);
    now = HOUR_MS;
    await keys.load(TEAM);

    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('fails when Access does not answer, and tries again next time', async () => {
    fetcher.mockResolvedValueOnce(new Response('down', { status: 502 }));

    await expect(keys.load(TEAM)).rejects.toThrow('502');
    expect(await keys.load(TEAM)).toEqual([key]);
  });

  it('rejects an answer without a key list', async () => {
    fetcher.mockResolvedValueOnce(Response.json({ public_cert: 'x' }));

    await expect(keys.load(TEAM)).rejects.toThrow();
  });
});
