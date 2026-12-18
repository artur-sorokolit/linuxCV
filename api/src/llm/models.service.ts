import type { ChatModel } from '../chat/chatTypes';
import { log } from '../log';
import { ModelCooldowns } from './modelCooldowns';
import { toFreeChatModels } from './openRouterCatalog';
import { CATALOG_URL, type OpenRouterClient } from './openrouterApi';

const CATALOG_TIMEOUT_MS = 15_000;
const CATALOG_TTL_MS = 10 * 60 * 1000;
const CONTEXT_LENGTH_OF_UNLISTED_MODEL = 8192;

export class ModelsService {
  constructor(
    private readonly client: OpenRouterClient,
    private readonly apiKey?: string
  ) {}

  private catalog: ChatModel[] = [];
  private fetchedAt = 0;
  private inFlight: Promise<ChatModel[]> | null = null;
  private readonly cooldowns = new ModelCooldowns();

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

    return toFreeChatModels(body);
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
    return this.cooldowns.isCoolingDown(modelId);
  }

  isFreeTierCoolingDown(): boolean {
    return this.cooldowns.isFreeTierCoolingDown();
  }

  markRateLimited(modelId: string, retryAfterSeconds?: number): void {
    this.cooldowns.markRateLimited(modelId, retryAfterSeconds);
  }

  markFreeTierLimited(retryAfterSeconds?: number): void {
    this.cooldowns.markFreeTierLimited(retryAfterSeconds);
  }
}
