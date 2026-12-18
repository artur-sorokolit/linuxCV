import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { request } from '../src/http';
import { expectResponse } from '../src/expectResponse';
import { CONTRACT_MODEL, newVisitor, startSession } from '../src/chatFixtures';
import { chatModel, chatSession, errorEnvelope, storedMessage } from '../src/schemas';

const MAX_TITLE_LENGTH = 120;

describe('GET /api/chat/models', () => {
  it('lists chat models', async () => {
    expectResponse(await request('/api/chat/models'), 200, z.array(chatModel));
  });
});

describe('POST /api/chat/sessions', () => {
  it('creates an empty session titled New Chat by default', async () => {
    const session = await startSession(newVisitor());

    expect(session).toMatchObject({
      title: 'New Chat',
      model: CONTRACT_MODEL,
      message_count: 0,
      last_message_at: null,
    });
  });

  it('cuts a long title to 120 characters', async () => {
    const session = await startSession(newVisitor(), 't'.repeat(MAX_TITLE_LENGTH + 80));

    expect(session.title).toBe('t'.repeat(MAX_TITLE_LENGTH));
  });

  it('requires the visitor header', async () => {
    const response = await request('/api/chat/sessions', { json: { model: CONTRACT_MODEL } });

    expectResponse(response, 400, errorEnvelope('VISITOR_ID_REQUIRED'));
  });

  it('rejects a visitor header that is not a UUID', async () => {
    const response = await request('/api/chat/sessions', {
      visitor: 'not-a-uuid',
      json: { model: CONTRACT_MODEL },
    });

    expectResponse(response, 400, errorEnvelope('VISITOR_ID_REQUIRED'));
  });

  it('rejects a request without a model', async () => {
    const response = await request('/api/chat/sessions', { visitor: newVisitor(), json: {} });

    expectResponse(response, 400, errorEnvelope('VALIDATION_ERROR'));
  });
});

describe('GET /api/chat/sessions', () => {
  it("lists only the visitor's own sessions, newest first", async () => {
    const visitor = newVisitor();
    const first = await startSession(visitor, 'First');
    const second = await startSession(visitor, 'Second');
    await startSession(newVisitor(), 'Someone else');

    const sessions = expectResponse(
      await request('/api/chat/sessions', { visitor }),
      200,
      z.array(chatSession)
    );

    expect(sessions.map((session) => session.id)).toEqual([second.id, first.id]);
  });

  it('requires the visitor header', async () => {
    expectResponse(await request('/api/chat/sessions'), 400, errorEnvelope('VISITOR_ID_REQUIRED'));
  });
});

describe('GET /api/chat/sessions/:id/history', () => {
  it('returns an empty history for a new session', async () => {
    const visitor = newVisitor();
    const session = await startSession(visitor);

    const history = expectResponse(
      await request(`/api/chat/sessions/${session.id}/history`, { visitor }),
      200,
      z.array(storedMessage)
    );

    expect(history).toEqual([]);
  });

  it("hides another visitor's session", async () => {
    const session = await startSession(newVisitor());

    const response = await request(`/api/chat/sessions/${session.id}/history`, {
      visitor: newVisitor(),
    });

    expectResponse(response, 404, errorEnvelope('SESSION_NOT_FOUND'));
  });

  it('answers 404 for an unknown session', async () => {
    const response = await request(`/api/chat/sessions/${randomUUID()}/history`, {
      visitor: newVisitor(),
    });

    expectResponse(response, 404, errorEnvelope('SESSION_NOT_FOUND'));
  });

  it('rejects a session id that is not a UUID', async () => {
    const response = await request('/api/chat/sessions/not-a-uuid/history', {
      visitor: newVisitor(),
    });

    expectResponse(response, 400, errorEnvelope('VALIDATION_ERROR'));
  });
});
