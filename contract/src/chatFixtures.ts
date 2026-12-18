import { randomUUID } from 'node:crypto';
import { request } from './http';
import { expectResponse } from './expectResponse';
import { chatSession } from './schemas';

export const CONTRACT_MODEL = 'contract/test-model';

export const newVisitor = (): string => randomUUID();

export const startSession = async (visitor: string, title?: string) =>
  expectResponse(
    await request('/api/chat/sessions', { visitor, json: { model: CONTRACT_MODEL, title } }),
    201,
    chatSession
  );
