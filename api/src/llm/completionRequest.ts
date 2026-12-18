import type { ChatMessage } from '../chat/chatTypes';
import { estimateTokens, fitHistoryToBudget } from './contextWindow';
import { llmConfig } from './llmConfig';
import type { ModelsService } from './models.service';
import { CHAT_COMPLETIONS_URL, type OpenRouterClient } from './openrouterApi';
import { completionDeltas } from './openrouterStream';
import { toProviderError } from './providerErrors';

const TOKEN_ESTIMATE_ERROR_MARGIN = 512;

export interface StreamCompletion {
  message: string;
  history: ChatMessage[];
  model: string;
  signal: AbortSignal;
}

export class CompletionRequest {
  constructor(
    private readonly apiKey: string,
    private readonly modelsService: ModelsService,
    private readonly client: OpenRouterClient
  ) {}

  async openStream({
    message,
    history,
    model,
    signal,
  }: StreamCompletion): Promise<AsyncGenerator<string>> {
    const messages = await this.buildMessages(message, history, model);
    try {
      const body = await this.client.postStream(
        CHAT_COMPLETIONS_URL,
        {
          model,
          messages,
          temperature: llmConfig.temperature,
          max_tokens: llmConfig.maxTokens,
          stream: true,
        },
        { apiKey: this.apiKey, signal }
      );
      return completionDeltas(body);
    } catch (error: unknown) {
      throw toProviderError(error);
    }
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
}
