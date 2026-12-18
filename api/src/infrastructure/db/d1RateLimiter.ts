import { sql } from 'drizzle-orm';
import type { RateLimiter, RateWindow } from '../../ports/rateLimiter';
import type { Database } from './createDb';

const secondsAgo = (seconds: number) =>
  sql`strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ${`-${seconds} seconds`})`;

export class D1RateLimiter implements RateLimiter {
  constructor(private readonly db: Database) {}

  async allow({ bucket, key, limit, windowSeconds }: RateWindow): Promise<boolean> {
    const result = await this.db.run(sql`
      INSERT INTO rate_events (bucket, key)
      SELECT ${bucket}, ${key}
      WHERE (
        SELECT COUNT(*) FROM rate_events
        WHERE bucket = ${bucket} AND key = ${key} AND created_at > ${secondsAgo(windowSeconds)}
      ) < ${limit}
    `);
    return result.meta.changes === 1;
  }

  async purgeOlderThan(seconds: number): Promise<number> {
    const result = await this.db.run(
      sql`DELETE FROM rate_events WHERE created_at < ${secondsAgo(seconds)}`
    );
    return result.meta.changes;
  }
}
