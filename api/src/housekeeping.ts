import type { WorkerEnv } from './appEnv';
import { loadConfig } from './config';
import { createDb } from './infrastructure/db/createDb';
import { D1ChatRepository } from './infrastructure/db/d1ChatRepository';
import { D1RateLimiter } from './infrastructure/db/d1RateLimiter';

const RATE_EVENT_TTL_SECONDS = 24 * 60 * 60;

const purgeRateEvents = async (env: WorkerEnv): Promise<void> => {
  const removed = await new D1RateLimiter(createDb(env)).purgeOlderThan(RATE_EVENT_TTL_SECONDS);
  console.log(`🧹 Purged ${removed} expired rate counters`);
};

const purgeConversations = async (env: WorkerEnv): Promise<void> => {
  const { chatRetentionDays } = loadConfig(env);
  if (chatRetentionDays <= 0) {
    return;
  }
  const removed = await new D1ChatRepository(createDb(env)).purgeConversationsOlderThan(
    chatRetentionDays
  );
  console.log(`🧹 Purged ${removed} expired conversations`);
};

const report = (task: string) => (error: unknown) => {
  console.error(`🔴 Housekeeping task "${task}" failed:`, error);
};

export const housekeeping = async (env: WorkerEnv): Promise<void> => {
  await Promise.all([
    purgeRateEvents(env).catch(report('rate counters')),
    purgeConversations(env).catch(report('conversations')),
  ]);
};
