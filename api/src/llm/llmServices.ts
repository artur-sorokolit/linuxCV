import { ModelsService } from './models.service';
import { OpenRouterService } from './openrouter.service';
import { fetchClient } from './openrouterApi';
import { OpenRouterScopeGate } from './scopeGate';

export interface LlmServices {
  models: ModelsService;
  gate: OpenRouterScopeGate;
  provider: OpenRouterService;
}

let isolateServices: { apiKey: string | undefined; services: LlmServices } | undefined;

export const llmServices = (apiKey: string | undefined): LlmServices => {
  if (isolateServices && isolateServices.apiKey === apiKey) {
    return isolateServices.services;
  }
  const models = new ModelsService(fetchClient, apiKey);
  const services = {
    models,
    gate: new OpenRouterScopeGate(fetchClient, apiKey),
    provider: new OpenRouterService(apiKey, models, fetchClient),
  };
  isolateServices = { apiKey, services };
  return services;
};
