import type { WorkerEnv } from '../appEnv';
import { loadConfig } from '../config';
import { createLlmServices, type LlmServices } from '../llm/llmServices';

export interface AppDependencies {
  llm: LlmServices;
}

export const createDependencies = (env: WorkerEnv): AppDependencies => ({
  llm: createLlmServices(loadConfig(env).openrouterApiKey),
});
