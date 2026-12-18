import { ChatService } from '../chat/chat.service';
import type { Database } from '../infrastructure/db/createDb';
import { D1ChatRepository } from '../infrastructure/db/d1ChatRepository';
import type { LlmServices } from '../llm/llmServices';

export const createChatService = (db: Database, llm: LlmServices): ChatService =>
  new ChatService(new D1ChatRepository(db), llm.provider, llm.gate);
