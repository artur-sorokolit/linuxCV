import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import type { AppEnv, WorkerEnv } from '../appEnv';
import { requireVisitorToken, visitorFootprint } from '../chat/visitor';
import { createChatService } from '../composition/chatService';
import { createDb } from '../infrastructure/db/createDb';
import type { LlmServices } from '../llm/llmServices';
import { log } from '../log';
import { errorResponse } from '../middleware/errorResponse';
import { rateLimit } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import { chatMessageSchema, createSessionSchema, sessionIdSchema } from '../validation/chat.schema';

const chatLimit = rateLimit({
  bucket: 'chat',
  limit: 20,
  windowSeconds: 5 * 60,
  message: 'Too many messages. Please wait a moment before sending another.',
});

const dailyMessageLimit = rateLimit({
  bucket: 'chat-day',
  limit: 100,
  windowSeconds: 24 * 60 * 60,
  message: 'You have reached the daily message limit. Please come back tomorrow.',
  code: 'DAILY_LIMIT',
});

const HEARTBEAT_MS = 10_000;

const eventData = (payload: unknown): string => JSON.stringify(payload);

export const chatRoutes = (llm: LlmServices) => {
  const chatService = (env: WorkerEnv) => createChatService(createDb(env), llm);

  return new Hono<AppEnv>()
    .get('/models', async (c) => c.json(await llm.models.getAvailable()))
    .post('/', chatLimit, dailyMessageLimit, validate('json', chatMessageSchema), async (c) => {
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
    .post(
      '/stream',
      chatLimit,
      dailyMessageLimit,
      validate('json', chatMessageSchema),
      async (c) => {
        const { message, sessionId, model } = c.req.valid('json');
        const visitor = visitorFootprint(c.req.raw, c.var.clientIpHash);
        const service = chatService(c.env);
        const disconnect = new AbortController();

        return streamSSE(c, async (stream) => {
          stream.onAbort(() => disconnect.abort());
          c.req.raw.signal.addEventListener('abort', () => disconnect.abort(), { once: true });

          const heartbeat = setInterval(() => {
            void stream.write(': ping\n\n');
          }, HEARTBEAT_MS);

          try {
            const result = await service.processMessageStream(
              { visitor, sessionId, message, model },
              {
                text: (chunk) =>
                  stream.writeSSE({ event: 'delta', data: eventData({ text: chunk }) }),
                replace: (text) => stream.writeSSE({ event: 'replace', data: eventData({ text }) }),
              },
              disconnect.signal
            );

            log.info('chat.streamed', {
              sessionId,
              model: result.modelUsed,
              status: result.status,
            });
            await stream.writeSSE({
              event: 'done',
              data: eventData({ status: result.status, modelUsed: result.modelUsed }),
            });
          } catch (error: unknown) {
            if (!disconnect.signal.aborted) {
              const { body } = errorResponse(error);
              await stream.writeSSE({ event: 'error', data: eventData(body.error) });
            }
          } finally {
            clearInterval(heartbeat);
          }
        });
      }
    )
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
