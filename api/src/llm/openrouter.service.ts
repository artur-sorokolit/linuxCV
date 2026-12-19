import type { ChatMessage, LLMProvider, LLMStream } from '../chat/chatTypes';
import { describeFailure, log } from '../log';
import { CompletionRequest } from './completionRequest';
import { llmConfig } from './llmConfig';
import type { ModelsService } from './models.service';
import type { OpenRouterClient } from './openrouterApi';
import {
  chatUnavailableError,
  freeModelsBusyError,
  isInvalidApiKey,
  modelError,
} from './providerErrors';
import { readRateLimit } from './upstreamRateLimit';

const MAX_MODELS_PER_MESSAGE = 4;
export const TOTAL_BUDGET_MS = 45_000;
export const REQUEST_TIMEOUT_MS = 20_000;
const MIN_ATTEMPT_MS = 3_000;
const FAILURE_COOLDOWN_SECONDS = 120;

interface Attempt {
  completion: CompletionRequest;
  message: string;
  history: ChatMessage[];
  deadline: number;
  firstRealFailure: unknown;
  signal?: AbortSignal;
}

const withRouterLast = (ids: string[]): string[] => {
  const own = ids.filter((id) => id !== llmConfig.routerModel).slice(0, MAX_MODELS_PER_MESSAGE);
  return [...own, llmConfig.routerModel];
};

export class OpenRouterService implements LLMProvider {
  constructor(
    private readonly apiKey: string | undefined,
    private readonly modelsService: ModelsService,
    private readonly client: OpenRouterClient
  ) {}

  async chatStream(
    message: string,
    history: ChatMessage[],
    model?: string,
    signal?: AbortSignal
  ): Promise<LLMStream> {
    if (!this.apiKey) {
      throw chatUnavailableError();
    }

    return this.tryInTurn(await this.buildCandidates(model), {
      completion: new CompletionRequest(this.apiKey, this.modelsService, this.client),
      message,
      history,
      deadline: Date.now() + TOTAL_BUDGET_MS,
      firstRealFailure: undefined,
      signal,
    });
  }

  private async tryInTurn([model, ...fallbacks]: string[], attempt: Attempt): Promise<LLMStream> {
    const remainingMs = attempt.deadline - Date.now();
    if (model === undefined || remainingMs < MIN_ATTEMPT_MS) {
      throw attempt.firstRealFailure ?? freeModelsBusyError();
    }

    const controller = new AbortController();
    let timer = setTimeout(() => controller.abort(), Math.min(REQUEST_TIMEOUT_MS, remainingMs));
    const stopTimer = () => clearTimeout(timer);
    const signal = attempt.signal
      ? AbortSignal.any([controller.signal, attempt.signal])
      : controller.signal;

    try {
      const deltas = await attempt.completion.openStream({
        message: attempt.message,
        history: attempt.history,
        model,
        signal,
      });
      const first = await deltas.next();
      if (first.done || !first.value) {
        stopTimer();
        throw modelError(`Model ${model} returned an empty response`);
      }

      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(), Math.max(0, attempt.deadline - Date.now()));
      return { modelUsed: model, text: this.restOfStream(first.value, deltas, stopTimer) };
    } catch (error: unknown) {
      stopTimer();
      if (attempt.signal?.aborted) {
        throw error;
      }
      if (isInvalidApiKey(error)) {
        throw error;
      }
      log.warn('llm.model_failed', { model, ...describeFailure(error) });
      return this.continueAfterFailure(model, fallbacks, attempt, error);
    }
  }

  private async *restOfStream(
    first: string,
    rest: AsyncGenerator<string>,
    stopTimer: () => void
  ): AsyncGenerator<string> {
    try {
      yield first;
      for await (const delta of rest) {
        yield delta;
      }
    } finally {
      stopTimer();
      await rest.return(undefined);
    }
  }

  private continueAfterFailure(
    model: string,
    fallbacks: string[],
    attempt: Attempt,
    error: unknown
  ): Promise<LLMStream> {
    const { scope, retryAfterSeconds } = readRateLimit(error);
    if (scope === null) {
      this.modelsService.markRateLimited(model, FAILURE_COOLDOWN_SECONDS);
    }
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
      return withRouterLast([preferred]);
    }

    if (servable.length === 0) {
      return [];
    }

    const ids = servable.map((m) => m.id);
    const ordered = ids.includes(preferred)
      ? [preferred, ...ids.filter((id) => id !== preferred)]
      : ids;
    return withRouterLast(ordered);
  }
}
