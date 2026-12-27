import type { WorkerEnv } from './appEnv';
import { backUpDatabase } from './backup/backUpDatabase';
import type { LLMProvider } from './chat/chatTypes';
import { warmSuggestions } from './chat/suggestionWarmer';
import { createSuggestionCache } from './composition/suggestionCache';
import { createDb } from './infrastructure/db/createDb';
import { D1ChatRepository } from './infrastructure/db/d1ChatRepository';
import { D1RateLimiter } from './infrastructure/db/d1RateLimiter';
import { log } from './log';
import type { SettingsReader } from './ports/settingsStore';

const RATE_EVENT_TTL_SECONDS = 24 * 60 * 60;

const purgeRateEvents = async (env: WorkerEnv): Promise<void> => {
  const removed = await new D1RateLimiter(createDb(env)).purgeOlderThan(RATE_EVENT_TTL_SECONDS);
  log.info('housekeeping.purged', { task: 'rate counters', removed });
};

const purgeConversations = async (env: WorkerEnv, settings: SettingsReader): Promise<void> => {
  const { chatRetentionDays } = await settings.load();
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

const backUp = async (env: WorkerEnv): Promise<void> => {
  const outcome = await backUpDatabase(env, new Date());
  log.info('housekeeping.backup', { outcome });
};

const report = (task: string) => (error: unknown) => {
  log.error('housekeeping.failed', error, { task });
};

export const housekeeping = async (
  env: WorkerEnv,
  provider: LLMProvider,
  settings: SettingsReader
): Promise<void> => {
  await backUp(env).catch(report('backup'));
  await Promise.all([
    purgeRateEvents(env).catch(report('rate counters')),
    purgeConversations(env, settings).catch(report('conversations')),
    warmSuggestionAnswers(env, provider).catch(report('suggestion answers')),
  ]);
};
