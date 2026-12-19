import { httpError } from '../httpError';
import type { MessageBudget } from '../ports/messageBudget';
import type { RateLimiter } from '../ports/rateLimiter';

interface BudgetWindow {
  bucket: string;
  limit: number;
  windowSeconds: number;
  code: string;
  message: string;
}

const WINDOWS: readonly BudgetWindow[] = [
  {
    bucket: 'chat',
    limit: 20,
    windowSeconds: 5 * 60,
    code: 'RATE_LIMITED',
    message: 'Too many messages. Please wait a moment before sending another.',
  },
  {
    bucket: 'chat-day',
    limit: 100,
    windowSeconds: 24 * 60 * 60,
    code: 'DAILY_LIMIT',
    message: 'You have reached the daily message limit. Please come back tomorrow.',
  },
];

export class VisitorBudget implements MessageBudget {
  constructor(private readonly limiter: RateLimiter) {}

  async spend(ipHash: string): Promise<void> {
    for (const { bucket, limit, windowSeconds, code, message } of WINDOWS) {
      const allowed = await this.limiter.allow({ bucket, key: ipHash, limit, windowSeconds });
      if (!allowed) {
        throw httpError(429, code, message);
      }
    }
  }
}
