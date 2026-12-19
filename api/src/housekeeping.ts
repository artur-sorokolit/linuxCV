import type { WorkerEnv } from './appEnv';
import type { LLMProvider } from './chat/chatTypes';
import { warmSuggestions } from './chat/suggestionWarmer';
import { createSuggestionCache } from './composition/suggestionCache';
import { loadConfig } from './config';
import { createDb } from './infrastructure/db/createDb';
import { D1ChatRepository } from './infrastructure/db/d1ChatRepository';
import { D1RateLimiter } from './infrastructure/db/d1RateLimiter';
import { log } from './log';

const RATE_EVENT_TTL_SECONDS = 24 * 60 * 60;

const purgeRateEvents = async (env: WorkerEnv): Promise<void> => {
  const removed = await new D1RateLimiter(createDb(env)).purgeOlderThan(RATE_EVENT_TTL_SECONDS);
  log.info('housekeeping.purged', { task: 'rate counters', removed });
};

const purgeConversations = async (env: WorkerEnv): Promise<void> => {
  const { chatRetentionDays } = loadConfig(env);
  if (chatRetentionDays <= 0) {
    return;
  }
  const removed = await new D1ChatRepository(createDb(env)).purgeConversationsOlderThan(
    chatRetentionDays
  );
  log.info('housekeeping.purged', { task: 'conversations', removed });
};

const warmSuggestionAnswers = async (env: WorkerEnv, provider: LLMProvider): Promise<void> => {
  const tally = await warmSuggestions(createSuggestionCache(createDb(env)), provider);
  log.info('housekeeping.warmed', { task: 'suggestion answers', ...tally });
};

const report = (task: string) => (error: unknown) => {
  log.error('housekeeping.failed', error, { task });
};

export const housekeeping = async (env: WorkerEnv, provider: LLMProvider): Promise<void> => {
  await Promise.all([
    purgeRateEvents(env).catch(report('rate counters')),
    purgeConversations(env).catch(report('conversations')),
    warmSuggestionAnswers(env, provider).catch(report('suggestion answers')),
  ]);
};
