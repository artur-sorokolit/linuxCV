import { allChatSuggestions } from '../../../shared/data/chatSuggestions';
import { SuggestionCache } from '../chat/suggestionCache';
import type { Database } from '../infrastructure/db/createDb';
import { D1AnswerStore } from '../infrastructure/db/d1AnswerStore';
import { llmConfig } from '../llm/llmConfig';

export const createSuggestionCache = (db: Database): SuggestionCache =>
  new SuggestionCache(new D1AnswerStore(db), allChatSuggestions, llmConfig.systemPrompt);
