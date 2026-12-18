import { z } from 'zod';
import type { ChatModel } from '../chat/chatTypes';
import { llmConfig } from './llmConfig';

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

const SAFETY_CLASSIFIER_NAME = /content-safety|guard|moderation/i;

const parseModels = (body: unknown): OpenRouterModel[] =>
  (catalogSchema.safeParse(body).data?.data ?? []).flatMap((entry) => {
    const parsed = openRouterModelSchema.safeParse(entry);
    return parsed.success ? [parsed.data] : [];
  });

const isFree = (m: OpenRouterModel): boolean =>
  Number(m.pricing?.prompt ?? NaN) === 0 && Number(m.pricing?.completion ?? NaN) === 0;

const isTextOnlyOut = (m: OpenRouterModel): boolean => {
  const out = m.architecture?.output_modalities;
  if (!out) {
    return true;
  }
  return out.includes('text') && out.every((modality) => modality === 'text');
};

const isSafetyClassifier = (m: OpenRouterModel): boolean =>
  SAFETY_CLASSIFIER_NAME.test(m.id) || SAFETY_CLASSIFIER_NAME.test(m.name || '');

const isFreeChatModel = (m: OpenRouterModel): boolean =>
  isFree(m) && isTextOnlyOut(m) && !isSafetyClassifier(m);

const toDisplayName = (m: OpenRouterModel): string =>
  (m.name || m.id)
    .replace(/^[^:]+:\s*/, '')
    .replace(/\s*\(free\)\s*$/i, '')
    .trim();

const toChatModel = (m: OpenRouterModel): ChatModel => ({
  id: m.id,
  name: toDisplayName(m),
  provider: m.id.split('/')[0] || 'unknown',
  contextLength: m.context_length || 0,
});

const defaultModelFirstThenLongestContext = (a: ChatModel, b: ChatModel): number => {
  if (a.id === llmConfig.model) {
    return -1;
  }
  if (b.id === llmConfig.model) {
    return 1;
  }
  return b.contextLength - a.contextLength;
};

export const toFreeChatModels = (catalogBody: unknown): ChatModel[] =>
  parseModels(catalogBody)
    .filter(isFreeChatModel)
    .map(toChatModel)
    .sort(defaultModelFirstThenLongestContext);
