import type { HonoJsonWebKey } from 'hono/utils/jwt/jws';

export interface AccessKeys {
  load(teamDomain: string): Promise<HonoJsonWebKey[]>;
}
