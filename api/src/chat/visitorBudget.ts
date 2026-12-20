import { httpError } from '../httpError';
import type { MessageBudget } from '../ports/messageBudget';
import type { RateLimiter } from '../ports/rateLimiter';
import type { SettingsReader } from '../ports/settingsStore';
import type { SiteSettings } from '../settings/siteSettings';

interface BudgetWindow {
  bucket: string;
  limit: number;
  windowSeconds: number;
  code: string;
  message: string;
}

const windowsFor = ({ chatBurstLimit, chatDailyLimit }: SiteSettings): BudgetWindow[] => [
  {
    bucket: 'chat',
    limit: chatBurstLimit,
    windowSeconds: 5 * 60,
    code: 'RATE_LIMITED',
    message: 'Too many messages. Please wait a moment before sending another.',
  },
  {
    bucket: 'chat-day',
    limit: chatDailyLimit,
    windowSeconds: 24 * 60 * 60,
    code: 'DAILY_LIMIT',
    message: 'You have reached the daily message limit. Please come back tomorrow.',
  },
];

export class VisitorBudget implements MessageBudget {
  constructor(
    private readonly limiter: RateLimiter,
    private readonly settings: SettingsReader
  ) {}

  async spend(ipHash: string): Promise<void> {
    const windows = windowsFor(await this.settings.load());
    for (const { bucket, limit, windowSeconds, code, message } of windows) {
      const allowed = await this.limiter.allow({ bucket, key: ipHash, limit, windowSeconds });
      if (!allowed) {
        throw httpError(429, code, message);
      }
    }
  }
}
