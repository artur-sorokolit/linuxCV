import { buildSystemPrompt } from '../chat/prompt.service';

export const llmConfig = {
  model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
  routerModel: 'openrouter/free',
  scopeGateModel: 'nvidia/nemotron-3-nano-30b-a3b:free',
  get systemPrompt(): string {
    return buildSystemPrompt();
  },
  maxTokens: 1000,
  temperature: 0.2,
};
