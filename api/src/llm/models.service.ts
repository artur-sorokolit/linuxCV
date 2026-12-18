import { z } from 'zod';
import type { ChatModel } from '../chat/chatTypes';
import { log } from '../log';
import { llmConfig } from './llmConfig';
import { CATALOG_URL, type OpenRouterClient } from './openrouterApi';

const CATALOG_TIMEOUT_MS = 15_000;
const CATALOG_TTL_MS = 10 * 60 * 1000;
const COOLDOWN_WITHOUT_RETRY_AFTER_MS = 60 * 1000;
export const MAX_COOLDOWN_MS = 60 * 60 * 1000;
const CONTEXT_LENGTH_OF_UNLISTED_MODEL = 8192;

const openRouterModelSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  context_length: z.number().nullish(),
  pricing: z
    .object({ prompt: z.string().optional(), completion: z.string().optional() })
    .loose()
    .optional(),
  architecture: z
    .object({ output_modalities: z.array(z.string()).optional() })
    .loose()
    .optional(),
});

const catalogSchema = z.object({ data: z.array(z.unknown()).default([]) });

type OpenRouterModel = z.infer<typeof openRouterModelSchema>;

const parseModels = (body: unknown): OpenRouterModel[] =>
  (catalogSchema.safeParse(body).data?.data ?? []).flatMap((entry) => {
    const parsed = openRouterModelSchema.safeParse(entry);
    return parsed.success ? [parsed.data] : [];
  });

const cooldownUntil = (retryAfterSeconds?: number): number =>
  Date.now() +
  Math.min(
    retryAfterSeconds ? retryAfterSeconds * 1000 : COOLDOWN_WITHOUT_RETRY_AFTER_MS,
    MAX_COOLDOWN_MS
  );

const isFree = (m: OpenRouterModel): boolean =>
  Number(m.pricing?.prompt ?? NaN) === 0 && Number(m.pricing?.completion ?? NaN) === 0;

const isTextOnlyOut = (m: OpenRouterModel): boolean => {
  const out = m.architecture?.output_modalities;
  if (!out) {
    return true;
  }
  return out.includes('text') && out.every((modality) => modality === 'text');
};

const SAFETY_CLASSIFIER_NAME = /content-safety|guard|moderation/i;
const isSafetyClassifier = (m: OpenRouterModel): boolean =>
  SAFETY_CLASSIFIER_NAME.test(m.id) || SAFETY_CLASSIFIER_NAME.test(m.name || '');

const defaultModelFirstThenLongestContext = (a: ChatModel, b: ChatModel): number => {
  if (a.id === llmConfig.model) {
    return -1;
  }
  if (b.id === llmConfig.model) {
    return 1;
  }
  return b.contextLength - a.contextLength;
};

const toDisplayName = (m: OpenRouterModel): string =>
  (m.name || m.id)
    .replace(/^[^:]+:\s*/, '')
    .replace(/\s*\(free\)\s*$/i, '')
    .trim();

export class ModelsService {
  constructor(
    private readonly client: OpenRouterClient,
    private readonly apiKey?: string
  ) {}

  private catalog: ChatModel[] = [];
  private fetchedAt = 0;
  private inFlight: Promise<ChatModel[]> | null = null;
  private cooldownUntilByModel = new Map<string, number>();
  private freeTierCooldownUntil = 0;

  async getCatalog(): Promise<ChatModel[]> {
    const fresh = Date.now() - this.fetchedAt < CATALOG_TTL_MS;
    if (fresh && this.catalog.length > 0) {
      return this.catalog;
    }
    if (this.inFlight) {
      return this.inFlight;
    }

    this.inFlight = this.fetchCatalog()
      .then((models) => {
        this.catalog = models;
        this.fetchedAt = Date.now();
        return models;
      })
      .catch((error: unknown) => {
        log.error('llm.catalog_refresh_failed', error);
        return this.catalog;
      })
      .finally(() => {
        this.inFlight = null;
      });

    return this.inFlight;
  }

  private async fetchCatalog(): Promise<ChatModel[]> {
    const body = await this.client.get(CATALOG_URL, {
      apiKey: this.apiKey,
      timeoutMs: CATALOG_TIMEOUT_MS,
    });

    return parseModels(body)
      .filter((m) => isFree(m) && isTextOnlyOut(m) && !isSafetyClassifier(m))
      .map((m) => ({
        id: m.id,
        name: toDisplayName(m),
        provider: m.id.split('/')[0] || 'unknown',
        contextLength: m.context_length || 0,
      }))
      .sort(defaultModelFirstThenLongestContext);
  }

  async getAvailable(): Promise<ChatModel[]> {
    const servable = await this.getServable();
    return servable.length > 0 ? servable : this.getCatalog();
  }

  async getServable(): Promise<ChatModel[]> {
    if (this.isFreeTierCoolingDown()) {
      return [];
    }
    const catalog = await this.getCatalog();
    return catalog.filter((m) => !this.isCoolingDown(m.id));
  }

  async getContextLength(modelId: string): Promise<number> {
    const catalog = await this.getCatalog();
    return catalog.find((m) => m.id === modelId)?.contextLength || CONTEXT_LENGTH_OF_UNLISTED_MODEL;
  }

  isCoolingDown(modelId: string): boolean {
    const until = this.cooldownUntilByModel.get(modelId);
    if (until === undefined) {
      return false;
    }
    if (Date.now() >= until) {
      this.cooldownUntilByModel.delete(modelId);
      return false;
    }
    return true;
  }

  isFreeTierCoolingDown(): boolean {
    return Date.now() < this.freeTierCooldownUntil;
  }

  markRateLimited(modelId: string, retryAfterSeconds?: number): void {
    this.cooldownUntilByModel.set(modelId, cooldownUntil(retryAfterSeconds));
  }

  markFreeTierLimited(retryAfterSeconds?: number): void {
    this.freeTierCooldownUntil = cooldownUntil(retryAfterSeconds);
  }
}
