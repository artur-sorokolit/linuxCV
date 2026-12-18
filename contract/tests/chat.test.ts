import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { env } from '../src/env';
import { request } from '../src/http';
import { expectResponse } from '../src/expectResponse';
import { CONTRACT_MODEL, newVisitor, startSession } from '../src/chatFixtures';
import { chatModel, chatReply, chatSession, errorEnvelope, storedMessage } from '../src/schemas';

const MAX_MESSAGE_LENGTH = 4000;
const QUESTION = 'What does Artur work on right now?';

const ask = (visitor: string, body: Record<string, unknown>) =>
  request('/api/chat', { visitor, json: body });

describe('POST /api/chat', () => {
  it.each([
    ['an empty message', { message: '   ', sessionId: randomUUID(), model: CONTRACT_MODEL }],
    [
      'a message over 4000 characters',
      {
        message: 'x'.repeat(MAX_MESSAGE_LENGTH + 1),
        sessionId: randomUUID(),
        model: CONTRACT_MODEL,
      },
    ],
    [
      'a session id that is not a UUID',
      { message: QUESTION, sessionId: 'abc', model: CONTRACT_MODEL },
    ],
    ['a missing model', { message: QUESTION, sessionId: randomUUID() }],
  ])('rejects %s', async (_case, body) => {
    expectResponse(await ask(newVisitor(), body), 400, errorEnvelope('VALIDATION_ERROR'));
  });

  it('requires the visitor header', async () => {
    const response = await request('/api/chat', {
      json: { message: QUESTION, sessionId: randomUUID(), model: CONTRACT_MODEL },
    });

    expectResponse(response, 400, errorEnvelope('VISITOR_ID_REQUIRED'));
  });

  it("refuses to answer in another visitor's session", async () => {
    const session = await startSession(newVisitor());

    const response = await ask(newVisitor(), {
      message: QUESTION,
      sessionId: session.id,
      model: CONTRACT_MODEL,
    });

    expectResponse(response, 404, errorEnvelope('SESSION_NOT_FOUND'));
  });

  it.runIf(env.liveChat)(
    'answers, keeps the turn in history and names the session after the question',
    async () => {
      const visitor = newVisitor();
      const [model] = expectResponse(
        await request('/api/chat/models'),
        200,
        z.array(chatModel).min(1)
      );
      const session = await startSession(visitor);

      const { reply } = expectResponse(
        await ask(visitor, { message: QUESTION, sessionId: session.id, model: model.id }),
        200,
        chatReply
      );

      const history = expectResponse(
        await request(`/api/chat/sessions/${session.id}/history`, { visitor }),
        200,
        z.array(storedMessage)
      );
      expect(history).toEqual([
        { role: 'user', content: QUESTION, status: 'ok' },
        { role: 'assistant', content: reply, status: 'ok' },
      ]);

      const [listed] = expectResponse(
        await request('/api/chat/sessions', { visitor }),
        200,
        z.array(chatSession)
      );
      expect(listed).toMatchObject({ id: session.id, message_count: 2 });
      expect(listed.title).toBe(`${QUESTION.slice(0, 27)}...`);
      expect(listed.last_message_at).not.toBeNull();
    }
  );
});
