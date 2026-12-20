import type { HonoJsonWebKey } from 'hono/utils/jwt/jws';
import { z } from 'zod';
import type { AccessKeys } from './accessKeys';

const jwksSchema = z.object({
  keys: z.array(z.looseObject({ kid: z.string(), kty: z.string() })).min(1),
});

interface CachedKeys {
  teamDomain: string;
  keys: Promise<HonoJsonWebKey[]>;
  loadedAt: number;
}

export class CloudflareAccessKeys implements AccessKeys {
  private cached: CachedKeys | undefined;

  constructor(
    private readonly fetcher: typeof fetch,
    private readonly ttlMs: number,
    private readonly now: () => number = Date.now
  ) {}

  load(teamDomain: string): Promise<HonoJsonWebKey[]> {
    const cached = this.cached;
    const fresh =
      cached && cached.teamDomain === teamDomain && this.now() - cached.loadedAt < this.ttlMs;
    if (fresh) {
      return cached.keys;
    }
    const keys = this.download(teamDomain);
    this.cached = { teamDomain, keys, loadedAt: this.now() };
    return keys;
  }

  private async download(teamDomain: string): Promise<HonoJsonWebKey[]> {
    try {
      const response = await this.fetcher(`https://${teamDomain}/cdn-cgi/access/certs`);
      if (!response.ok) {
        throw new Error(`Access keys answered ${response.status}`);
      }
      return jwksSchema.parse(await response.json()).keys;
    } catch (error) {
      this.cached = undefined;
      throw error;
    }
  }
}
