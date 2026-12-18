import { Hono } from 'hono';
import { defineMiddleware } from 'hono/handler';
import type { AppEnv, WorkerEnv } from '../appEnv';
import { ChatService } from '../chat/chat.service';
import { requireVisitorToken, visitorFootprint } from '../chat/visitor';
import { clientIp } from '../clientIp';
import { loadConfig } from '../config';
import { httpError } from '../httpError';
import { createDb } from '../infrastructure/db/createDb';
import { D1ChatRepository } from '../infrastructure/db/d1ChatRepository';
import { D1RateLimiter } from '../infrastructure/db/d1RateLimiter';
import { hashIp } from '../ipHash';
import { llmServices } from '../llm/llmServices';
import { log } from '../log';
import { validate } from '../middleware/validate';
import { chatMessageSchema, createSessionSchema, sessionIdSchema } from '../validation/chat.schema';

const CHAT_LIMIT = 20;
const CHAT_WINDOW_SECONDS = 5 * 60;

const chatLimit = defineMiddleware<AppEnv>(async (c, next) => {
  const { ipHashSalt } = loadConfig(c.env);
  const allowed = await new D1RateLimiter(createDb(c.env)).allow({
    bucket: 'chat',
    key: await hashIp(ipHashSalt, clientIp(c.req.raw.headers)),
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

const chatService = (env: WorkerEnv): ChatService => {
  const { gate, provider } = llmServices(loadConfig(env).openrouterApiKey);
  return new ChatService(new D1ChatRepository(createDb(env)), provider, gate);
};

export const chatRoutes = new Hono<AppEnv>()
  .get('/models', async (c) =>
    c.json(await llmServices(loadConfig(c.env).openrouterApiKey).models.getAvailable())
  )
  .post('/', chatLimit, validate('json', chatMessageSchema), async (c) => {
    const { message, sessionId, model } = c.req.valid('json');
    const visitor = await visitorFootprint(c.req.raw, loadConfig(c.env).ipHashSalt);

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
    const visitor = await visitorFootprint(c.req.raw, loadConfig(c.env).ipHashSalt);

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
