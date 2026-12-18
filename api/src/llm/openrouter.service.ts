import type { ChatMessage, LLMProvider } from '../chat/chatTypes';
import { describeFailure, log } from '../log';
import { CompletionRequest } from './completionRequest';
import { llmConfig } from './llmConfig';
import type { ModelsService } from './models.service';
import type { OpenRouterClient } from './openrouterApi';
import { freeModelsBusyError, isInvalidApiKey } from './providerErrors';
import { readRateLimit } from './upstreamRateLimit';

const MAX_MODELS_PER_MESSAGE = 4;
export const TOTAL_BUDGET_MS = 45_000;
export const REQUEST_TIMEOUT_MS = 20_000;
const MIN_ATTEMPT_MS = 3_000;

interface Attempt {
  completion: CompletionRequest;
  message: string;
  history: ChatMessage[];
  deadline: number;
  firstRealFailure: unknown;
}

type Reply = { reply: string; modelUsed: string };

export class OpenRouterService implements LLMProvider {
  constructor(
    private readonly apiKey: string | undefined,
    private readonly modelsService: ModelsService,
    private readonly client: OpenRouterClient
  ) {}

  async chat(message: string, history: ChatMessage[], model?: string): Promise<Reply> {
    if (!this.apiKey) {
      throw new Error('OpenRouter API key is not configured');
    }

    return this.tryInTurn(await this.buildCandidates(model), {
      completion: new CompletionRequest(this.apiKey, this.modelsService, this.client),
      message,
      history,
      deadline: Date.now() + TOTAL_BUDGET_MS,
      firstRealFailure: undefined,
    });
  }

  private async tryInTurn([model, ...fallbacks]: string[], attempt: Attempt): Promise<Reply> {
    const remainingMs = attempt.deadline - Date.now();
    if (model === undefined || remainingMs < MIN_ATTEMPT_MS) {
      throw attempt.firstRealFailure ?? freeModelsBusyError();
    }

    try {
      const reply = await attempt.completion.send({
        message: attempt.message,
        history: attempt.history,
        model,
        timeoutMs: Math.min(REQUEST_TIMEOUT_MS, remainingMs),
      });
      return { reply, modelUsed: model };
    } catch (error: unknown) {
      if (isInvalidApiKey(error)) {
        throw error;
      }
      log.warn('llm.model_failed', { model, ...describeFailure(error) });
      return this.continueAfterFailure(model, fallbacks, attempt, error);
    }
  }

  private continueAfterFailure(
    model: string,
    fallbacks: string[],
    attempt: Attempt,
    error: unknown
  ): Promise<Reply> {
    const { scope, retryAfterSeconds } = readRateLimit(error);
    if (scope === 'allFreeModels') {
      this.modelsService.markFreeTierLimited(retryAfterSeconds);
      throw attempt.firstRealFailure ?? freeModelsBusyError();
    }
    if (scope === 'thisModel') {
      this.modelsService.markRateLimited(model, retryAfterSeconds);
      return this.tryInTurn(fallbacks, attempt);
    }
    return this.tryInTurn(fallbacks, {
      ...attempt,
      firstRealFailure: attempt.firstRealFailure ?? error,
    });
  }

  private async buildCandidates(requested?: string): Promise<string[]> {
    const preferred = requested || llmConfig.model;
    const servable = await this.modelsService.getServable().catch(() => null);
    if (!servable) {
      return [preferred];
    }

    const ids = servable.map((m) => m.id);
    const ordered = ids.includes(preferred)
      ? [preferred, ...ids.filter((id) => id !== preferred)]
      : ids;
    return ordered.slice(0, MAX_MODELS_PER_MESSAGE);
  }
}
