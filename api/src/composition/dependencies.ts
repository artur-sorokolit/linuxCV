import type { WorkerEnv } from '../appEnv';
import { loadConfig } from '../config';
import { createDb } from '../infrastructure/db/createDb';
import { D1SettingsStore } from '../infrastructure/db/d1SettingsStore';
import { createLlmServices, type LlmServices } from '../llm/llmServices';
import type { SettingsReader } from '../ports/settingsStore';
import { CachedSettings } from '../settings/cachedSettings';

const SETTINGS_TTL_MS = 60_000;

export interface AppDependencies {
  llm: LlmServices;
  settings: SettingsReader;
}

export const createDependencies = (env: WorkerEnv): AppDependencies => ({
  llm: createLlmServices(loadConfig(env).openrouterApiKey),
  settings: new CachedSettings(new D1SettingsStore(createDb(env)), SETTINGS_TTL_MS),
});
