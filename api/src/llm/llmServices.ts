import { ModelsService } from './models.service';
import { OpenRouterService } from './openrouter.service';
import { fetchClient } from './openrouterApi';
import { OpenRouterScopeGate } from './scopeGate';

export interface LlmServices {
  models: ModelsService;
  gate: OpenRouterScopeGate;
  provider: OpenRouterService;
}

export const createLlmServices = (apiKey: string | undefined): LlmServices => {
  const models = new ModelsService(fetchClient, apiKey);
  return {
    models,
    gate: new OpenRouterScopeGate(fetchClient, apiKey),
    provider: new OpenRouterService(apiKey, models, fetchClient),
  };
};
