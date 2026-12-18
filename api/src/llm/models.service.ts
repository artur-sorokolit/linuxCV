import { z } from 'zod';
import type { ChatModel } from '../chat/chatTypes';
import { llmConfig } from './llmConfig';
import { CATALOG_URL, type OpenRouterClient } from './openrouterApi';

const CATALOG_TIMEOUT_MS = 15_000;
const CATALOG_TTL_MS = 10 * 60 * 1000;
// OpenRouter reports its own retry_after; this only covers responses that omit it.
const DEFAULT_COOLDOWN_MS = 60 * 1000;
export const MAX_COOLDOWN_MS = 60 * 60 * 1000;
// Used when a model answers but is absent from the catalog, so the budget still applies.
const FALLBACK_CONTEXT_LENGTH = 8192;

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
  Math.min(retryAfterSeconds ? retryAfterSeconds * 1000 : DEFAULT_COOLDOWN_MS, MAX_COOLDOWN_MS);

const isFree = (m: OpenRouterModel): boolean =>
  Number(m.pricing?.prompt ?? NaN) === 0 && Number(m.pricing?.completion ?? NaN) === 0;

// Text out and nothing else: image/audio generators (e.g. Lyria) are priced free
// and list "text" among their outputs, but they are not chat models.
const isTextOnlyOut = (m: OpenRouterModel): boolean => {
  const out = m.architecture?.output_modalities;
  if (!out) {
    return true;
  }
  return out.includes('text') && out.every((modality) => modality === 'text');
};

// Classifiers answer prompts with verdicts like "User Safety: safe" instead of
// prose. The catalog does not mark them, so match on how they are named.
const CLASSIFIER_PATTERN = /content-safety|guard|moderation/i;
const isClassifier = (m: OpenRouterModel): boolean =>
  CLASSIFIER_PATTERN.test(m.id) || CLASSIFIER_PATTERN.test(m.name || '');

// "NVIDIA: Nemotron 3 Super (free)" -> "Nemotron 3 Super"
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
  /** model id -> epoch ms until which it is known to be rate-limited upstream */
  private cooldowns = new Map<string, number>();
  /** epoch ms until which OpenRouter's account-wide free-model quota is known to be spent */
  private freeTierCooldownUntil = 0;

  /** Free, text-producing models, longest context first. Cached; never throws. */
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
        console.error('Failed to refresh the OpenRouter catalog:', error);
        // Serving a stale catalog beats failing the chat outright.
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
      .filter((m) => isFree(m) && isTextOnlyOut(m) && !isClassifier(m))
      .map((m) => ({
        id: m.id,
        name: toDisplayName(m),
        provider: m.id.split('/')[0] || 'unknown',
        contextLength: m.context_length || 0,
      }))
      .sort((a, b) => {
        // The router is the safest pick, so it leads and becomes the client's default.
        if (a.id === llmConfig.model) {
          return -1;
        }
        if (b.id === llmConfig.model) {
          return 1;
        }
        return b.contextLength - a.contextLength;
      });
  }

  /** For the model picker: never empty, because an empty dropdown helps nobody. */
  async getAvailable(): Promise<ChatModel[]> {
    const servable = await this.getServable();
    return servable.length > 0 ? servable : this.getCatalog();
  }

  /** For chat attempts: strictly excludes cooling-down models, so no attempt is wasted. */
  async getServable(): Promise<ChatModel[]> {
    if (this.isFreeTierCoolingDown()) {
      return [];
    }
    const catalog = await this.getCatalog();
    return catalog.filter((m) => !this.isCoolingDown(m.id));
  }

  async getContextLength(modelId: string): Promise<number> {
    const catalog = await this.getCatalog();
    return catalog.find((m) => m.id === modelId)?.contextLength || FALLBACK_CONTEXT_LENGTH;
  }

  isCoolingDown(modelId: string): boolean {
    const until = this.cooldowns.get(modelId);
    if (until === undefined) {
      return false;
    }
    if (Date.now() >= until) {
      this.cooldowns.delete(modelId);
      return false;
    }
    return true;
  }

  isFreeTierCoolingDown(): boolean {
    return Date.now() < this.freeTierCooldownUntil;
  }

  /** Called when one provider rate-limits a model, so it stops being offered until it recovers. */
  markRateLimited(modelId: string, retryAfterSeconds?: number): void {
    this.cooldowns.set(modelId, cooldownUntil(retryAfterSeconds));
  }

  /**
   * Called on OpenRouter's own free-model cap, which counts requests per account
   * rather than per model, so every ":free" id is spent at the same moment.
   */
  markFreeTierLimited(retryAfterSeconds?: number): void {
    this.freeTierCooldownUntil = cooldownUntil(retryAfterSeconds);
  }
}
