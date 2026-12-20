import { ChatService } from '../chat/chat.service';
import { VisitorBudget } from '../chat/visitorBudget';
import type { Database } from '../infrastructure/db/createDb';
import { D1ChatRepository } from '../infrastructure/db/d1ChatRepository';
import { D1RateLimiter } from '../infrastructure/db/d1RateLimiter';
import type { LlmServices } from '../llm/llmServices';
import type { SettingsReader } from '../ports/settingsStore';
import { createSuggestionCache } from './suggestionCache';

export const createChatService = (
  db: Database,
  llm: LlmServices,
  settings: SettingsReader
): ChatService =>
  new ChatService(
    new D1ChatRepository(db),
    llm.provider,
    llm.gate,
    createSuggestionCache(db),
    new VisitorBudget(new D1RateLimiter(db), settings)
  );
