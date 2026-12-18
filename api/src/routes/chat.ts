import { Hono } from 'hono';
import type { AppEnv, WorkerEnv } from '../appEnv';
import { requireVisitorToken, visitorFootprint } from '../chat/visitor';
import { createChatService } from '../composition/chatService';
import { createDb } from '../infrastructure/db/createDb';
import type { LlmServices } from '../llm/llmServices';
import { log } from '../log';
import { rateLimit } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import { chatMessageSchema, createSessionSchema, sessionIdSchema } from '../validation/chat.schema';

const chatLimit = rateLimit({
  bucket: 'chat',
  limit: 20,
  windowSeconds: 5 * 60,
  message: 'Too many messages. Please wait a moment before sending another.',
});

export const chatRoutes = (llm: LlmServices) => {
  const chatService = (env: WorkerEnv) => createChatService(createDb(env), llm);

  return new Hono<AppEnv>()
    .get('/models', async (c) => c.json(await llm.models.getAvailable()))
    .post('/', chatLimit, validate('json', chatMessageSchema), async (c) => {
      const { message, sessionId, model } = c.req.valid('json');
      const visitor = visitorFootprint(c.req.raw, c.var.clientIpHash);

      const { reply, modelUsed } = await chatService(c.env).processMessage({
        visitor,
        sessionId,
        message,
        model,
      });

      log.info('chat.answered', { sessionId, model: modelUsed });
      return c.json({ reply, modelUsed });
    })
    .post('/sessions', chatLimit, validate('json', createSessionSchema), async (c) => {
      const { model, title } = c.req.valid('json');
      const visitor = visitorFootprint(c.req.raw, c.var.clientIpHash);

      return c.json(await chatService(c.env).createSession(visitor, model, title), 201);
    })
    .get('/sessions', async (c) =>
      c.json(await chatService(c.env).listSessions(requireVisitorToken(c.req.raw.headers)))
    )
    .get('/sessions/:id/history', validate('param', sessionIdSchema), async (c) => {
      const visitorToken = requireVisitorToken(c.req.raw.headers);
      const { id } = c.req.valid('param');

      return c.json(await chatService(c.env).getHistory(visitorToken, id));
    });
};
