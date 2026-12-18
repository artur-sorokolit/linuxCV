import type { ChatMessage, LLMProvider } from '../chat/chatTypes';
import { describeFailure, log } from '../log';
import { estimateTokens, fitHistoryToBudget } from './contextWindow';
import { llmConfig } from './llmConfig';
import type { ModelsService } from './models.service';
import {
  CHAT_COMPLETIONS_URL,
  completionContent,
  upstreamErrorMessage,
  upstreamProviderCode,
  UpstreamError,
  type OpenRouterClient,
} from './openrouterApi';

const MAX_MODELS_PER_MESSAGE = 4;
export const TOTAL_BUDGET_MS = 45_000;
export const REQUEST_TIMEOUT_MS = 20_000;
const MIN_ATTEMPT_MS = 3_000;
const TOKEN_ESTIMATE_ERROR_MARGIN = 512;

type RateLimitScope = 'thisModel' | 'allFreeModels';

interface RateLimitInfo {
  scope: RateLimitScope | null;
  retryAfterSeconds?: number;
}

const isAuthError = (error: unknown): boolean => (error as { code?: string }).code === 'AUTH_ERROR';

const SMALLEST_EPOCH_MS_TIMESTAMP = 1e12;

const headerNumber = (headers: Headers, name: string): number => {
  const value = headers.get(name);
  return value === null ? Number.NaN : Number(value);
};

const readWaitSeconds = (error: UpstreamError): number | undefined => {
  const retryAfter = headerNumber(error.headers, 'retry-after');
  if (Number.isFinite(retryAfter)) {
    return retryAfter;
  }
  const reset = headerNumber(error.headers, 'x-ratelimit-reset');
  if (!Number.isFinite(reset)) {
    return undefined;
  }
  return reset >= SMALLEST_EPOCH_MS_TIMESTAMP ? (reset - Date.now()) / 1000 : reset;
};

const readRateLimit = (error: unknown): RateLimitInfo => {
  if (!(error instanceof UpstreamError) || error.status !== 429) {
    return { scope: null };
  }
  const providerCode = upstreamProviderCode(error.data);
  return {
    scope: providerCode ? 'thisModel' : 'allFreeModels',
    retryAfterSeconds: readWaitSeconds(error),
  };
};

const rateLimitError = (): Error =>
  Object.assign(
    new Error('The free models are all busy right now. Please try again in a moment.'),
    { code: 'RATE_LIMIT_EXCEEDED', status: 429 }
  );

export class OpenRouterService implements LLMProvider {
  constructor(
    private readonly apiKey: string | undefined,
    private readonly modelsService: ModelsService,
    private readonly client: OpenRouterClient
  ) {}

  async chat(
    message: string,
    history: ChatMessage[],
    model?: string
  ): Promise<{ reply: string; modelUsed: string }> {
    if (!this.apiKey) {
      throw new Error('OpenRouter API key is not configured');
    }

    const candidates = await this.buildCandidates(model);
    const deadline = Date.now() + TOTAL_BUDGET_MS;
    let substantiveError: unknown = null;

    for (const currentModel of candidates) {
      const remainingMs = deadline - Date.now();
      if (remainingMs < MIN_ATTEMPT_MS) {
        break;
      }

      try {
        const timeoutMs = Math.min(REQUEST_TIMEOUT_MS, remainingMs);
        const reply = await this.sendRequest(message, history, currentModel, timeoutMs);
        return { reply, modelUsed: currentModel };
      } catch (error: unknown) {
        if (isAuthError(error)) {
          throw error;
        }
        log.warn('llm.model_failed', { model: currentModel, ...describeFailure(error) });

        const { scope, retryAfterSeconds } = readRateLimit(error);
        if (scope === 'allFreeModels') {
          this.modelsService.markFreeTierLimited(retryAfterSeconds);
          break;
        }
        if (scope === 'thisModel') {
          this.modelsService.markRateLimited(currentModel, retryAfterSeconds);
        } else {
          substantiveError = substantiveError ?? error;
        }
      }
    }

    throw substantiveError ?? rateLimitError();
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

  private async buildMessages(
    message: string,
    history: ChatMessage[],
    model: string
  ): Promise<ChatMessage[]> {
    const systemPrompt = llmConfig.systemPrompt;
    const contextLength = await this.modelsService.getContextLength(model);
    const historyBudget =
      contextLength -
      llmConfig.maxTokens -
      estimateTokens(systemPrompt) -
      estimateTokens(message) -
      TOKEN_ESTIMATE_ERROR_MARGIN;

    return [
      { role: 'system', content: systemPrompt },
      ...fitHistoryToBudget(history, historyBudget),
      { role: 'user', content: message },
    ];
  }

  private async sendRequest(
    message: string,
    history: ChatMessage[],
    model: string,
    timeoutMs: number
  ): Promise<string> {
    const { apiKey } = this;
    if (!apiKey) {
      throw new Error('OpenRouter API key is not configured');
    }

    const messages = await this.buildMessages(message, history, model);

    try {
      const body = await this.client.post(
        CHAT_COMPLETIONS_URL,
        {
          model,
          messages,
          temperature: llmConfig.temperature,
          max_tokens: llmConfig.maxTokens,
        },
        { apiKey, timeoutMs }
      );

      const reply = completionContent(body);
      if (!reply) {
        throw new Error(`Model ${model} returned an empty response`);
      }
      return reply;
    } catch (error: unknown) {
      if (error instanceof UpstreamError) {
        const { status } = error;
        const upstreamMessage = upstreamErrorMessage(error.data);

        if (status === 401) {
          const authErr = new Error('Invalid API Key. Please check your OpenRouter configuration.');
          Object.assign(authErr, { code: 'AUTH_ERROR', status: 401 });
          throw authErr;
        }
        if (status !== 429 && upstreamMessage) {
          throw new Error(`OpenRouter Error: ${upstreamMessage}`);
        }
      }
      throw error;
    }
  }
}
