import { Hono } from 'hono';
import { defineMiddleware } from 'hono/handler';
import type { AppEnv, WorkerEnv } from '../appEnv';
import { ChatService } from '../chat/chat.service';
import { requireVisitorToken, visitorFootprint } from '../chat/visitor';
import type { Config } from '../config';
import { httpError } from '../httpError';
import { createDb } from '../infrastructure/db/createDb';
import { D1ChatRepository } from '../infrastructure/db/d1ChatRepository';
import { D1RateLimiter } from '../infrastructure/db/d1RateLimiter';
import { llmServices } from '../llm/llmServices';
import { log } from '../log';
import { validate } from '../middleware/validate';
import { chatMessageSchema, createSessionSchema, sessionIdSchema } from '../validation/chat.schema';

const CHAT_LIMIT = 20;
const CHAT_WINDOW_SECONDS = 5 * 60;

const chatLimit = defineMiddleware<AppEnv>(async (c, next) => {
  const allowed = await new D1RateLimiter(createDb(c.env)).allow({
    bucket: 'chat',
    key: c.var.clientIpHash,
    limit: CHAT_LIMIT,
    windowSeconds: CHAT_WINDOW_SECONDS,
  });
  if (!allowed) {
    throw httpError(
      429,
      'RATE_LIMITED',
      'Too many messages. Please wait a moment before sending another.'
    );
  }
  await next();
});

const chatService = (env: WorkerEnv, config: Config): ChatService => {
  const { gate, provider } = llmServices(config.openrouterApiKey);
  return new ChatService(new D1ChatRepository(createDb(env)), provider, gate);
};

export const chatRoutes = new Hono<AppEnv>()
  .get('/models', async (c) =>
    c.json(await llmServices(c.var.config.openrouterApiKey).models.getAvailable())
  )
  .post('/', chatLimit, validate('json', chatMessageSchema), async (c) => {
    const { message, sessionId, model } = c.req.valid('json');
    const visitor = visitorFootprint(c.req.raw, c.var.clientIpHash);

    const { reply, modelUsed } = await chatService(c.env, c.var.config).processMessage({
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

    return c.json(await chatService(c.env, c.var.config).createSession(visitor, model, title), 201);
  })
  .get('/sessions', async (c) =>
    c.json(
      await chatService(c.env, c.var.config).listSessions(requireVisitorToken(c.req.raw.headers))
    )
  )
  .get('/sessions/:id/history', validate('param', sessionIdSchema), async (c) => {
    const visitorToken = requireVisitorToken(c.req.raw.headers);
    const { id } = c.req.valid('param');

    return c.json(await chatService(c.env, c.var.config).getHistory(visitorToken, id));
  });
