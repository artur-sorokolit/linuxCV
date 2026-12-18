import { and, count, eq, gt, lt, sql } from 'drizzle-orm';
import type { RateLimiter, RateWindow } from '../../ports/rateLimiter';
import type { Database } from './createDb';
import { rateEvents } from './schema';
import { isoNow, isoSecondsAgo } from './sqlTime';

export class D1RateLimiter implements RateLimiter {
  constructor(private readonly db: Database) {}

  async allow({ bucket, key, limit, windowSeconds }: RateWindow): Promise<boolean> {
    const eventsInWindow = this.db
      .select({ total: count().as('total') })
      .from(rateEvents)
      .where(
        and(
          eq(rateEvents.bucket, bucket),
          eq(rateEvents.key, key),
          gt(rateEvents.createdAt, isoSecondsAgo(windowSeconds))
        )
      )
      .as('events_in_window');

    const result = await this.db.insert(rateEvents).select((qb) =>
      qb
        .select({
          id: sql<number>`NULL`.as('id'),
          bucket: sql<string>`${bucket}`.as('bucket'),
          key: sql<string>`${key}`.as('key'),
          createdAt: sql<string>`${isoNow}`.as('created_at'),
        })
        .from(eventsInWindow)
        .where(lt(eventsInWindow.total, limit))
    );
    return result.meta.changes === 1;
  }

  async purgeOlderThan(seconds: number): Promise<number> {
    const result = await this.db
      .delete(rateEvents)
      .where(lt(rateEvents.createdAt, isoSecondsAgo(seconds)));
    return result.meta.changes;
  }
}
