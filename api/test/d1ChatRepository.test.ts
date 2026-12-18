import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import type { VisitorFootprint } from '../src/chat/chatTypes';
import { createDb } from '../src/infrastructure/db/createDb';
import { D1ChatRepository } from '../src/infrastructure/db/d1ChatRepository';
import type { ChatTurn } from '../src/ports/chatRepository';
import { inSequence } from './inSequence';

const repository = () => new D1ChatRepository(createDb(env));

const footprint = (overrides: Partial<VisitorFootprint> = {}): VisitorFootprint => ({
  token: crypto.randomUUID(),
  ipHash: 'hash-1',
  browser: 'Firefox',
  os: 'Linux',
  isBot: false,
  country: 'UA',
  ...overrides,
});

const startSession = async (visitor = footprint(), title = 'New Chat') => {
  const repo = repository();
  await repo.rememberVisitor(visitor);
  const session = await repo.createSession({
    id: crypto.randomUUID(),
    title,
    model: 'model-a',
    visitorToken: visitor.token,
    ipHash: visitor.ipHash,
  });
  return { visitor, session };
};

const turn = (sessionId: string, overrides: Partial<ChatTurn> = {}): ChatTurn => ({
  sessionId,
  question: 'What is your stack?',
  answer: 'TypeScript',
  status: 'ok',
  model: 'model-a',
  modelUsed: 'model-a',
  error: null,
  latencyMs: 900,
  ...overrides,
});

describe('D1ChatRepository', () => {
  it('creates an empty session in the shape the API returns', async () => {
    const { session } = await startSession();

    expect(session).toEqual({
      id: session.id,
      title: 'New Chat',
      model: 'model-a',
      message_count: 0,
      created_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
      last_message_at: null,
    });
  });

  it('keeps the visitor footprint current on every visit', async () => {
    const visitor = footprint({ country: null, browser: null });
    await repository().rememberVisitor(footprint({ token: visitor.token, ipHash: 'old' }));

    await repository().rememberVisitor({ ...visitor, ipHash: 'new' });

    const row = await env.DB.prepare(
      'SELECT ip_hash, ua_browser, country FROM visitors WHERE token = ?'
    )
      .bind(visitor.token)
      .first();
    expect(row).toEqual({ ip_hash: 'new', ua_browser: 'Firefox', country: 'UA' });
  });

  it('finds a session only for its owner', async () => {
    const { visitor, session } = await startSession();

    expect(await repository().findSession(session.id, visitor.token)).toMatchObject({
      id: session.id,
    });
    expect(await repository().findSession(session.id, crypto.randomUUID())).toBeUndefined();
  });

  it('lists the most recently active session first', async () => {
    const visitor = footprint();
    const { session: older } = await startSession(visitor, 'Older');
    const { session: newer } = await startSession(visitor, 'Newer');
    await env.DB.prepare(
      "UPDATE chat_sessions SET created_at = '2026-01-01T00:00:00.000Z' WHERE id = ?"
    )
      .bind(older.id)
      .run();
    expect((await repository().listSessions(visitor.token)).map((s) => s.id)).toEqual([
      newer.id,
      older.id,
    ]);
    await repository().recordTurn(turn(older.id));

    const listed = await repository().listSessions(visitor.token);

    expect(listed.map((session) => session.id)).toEqual([older.id, newer.id]);
  });

  it('records a turn as a numbered question and answer and counts it', async () => {
    const { visitor, session } = await startSession();

    await repository().recordTurn(turn(session.id));

    const { results } = await env.DB.prepare(
      'SELECT seq, role, content, status FROM chat_messages WHERE session_id = ? ORDER BY seq'
    )
      .bind(session.id)
      .all();
    expect(results).toEqual([
      { seq: 1, role: 'user', content: 'What is your stack?', status: null },
      { seq: 2, role: 'assistant', content: 'TypeScript', status: 'ok' },
    ]);
    expect(await repository().findSession(session.id, visitor.token)).toMatchObject({
      message_count: 2,
      last_message_at: expect.any(String),
    });
  });

  it('numbers parallel turns without gaps or duplicates and keeps each pair together', async () => {
    const { session } = await startSession();

    await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        repository().recordTurn(turn(session.id, { question: `q${index}`, answer: `a${index}` }))
      )
    );

    const { results } = await env.DB.prepare(
      'SELECT seq, content FROM chat_messages WHERE session_id = ? ORDER BY seq'
    )
      .bind(session.id)
      .all<{ seq: number; content: string }>();
    const questions = results.filter((_, index) => index % 2 === 0);
    const answers = results.filter((_, index) => index % 2 === 1);
    expect(results.map((row) => row.seq)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(answers.map((row) => row.content)).toEqual(
      questions.map((row) => row.content.replace('q', 'a'))
    );
  });

  it('returns the conversation oldest first with each question carrying its outcome', async () => {
    const { session } = await startSession();
    await repository().recordTurn(turn(session.id, { question: 'Hi', answer: 'Hello' }));
    await repository().recordTurn(
      turn(session.id, { question: 'Pizza?', answer: 'Off topic', status: 'refused' })
    );

    expect(await repository().getConversation(session.id, 20)).toEqual([
      { role: 'user', content: 'Hi', status: 'ok' },
      { role: 'assistant', content: 'Hello', status: 'ok' },
      { role: 'user', content: 'Pizza?', status: 'refused' },
      { role: 'assistant', content: 'Off topic', status: 'refused' },
    ]);
  });

  it('keeps only the newest messages when the conversation is long', async () => {
    const { session } = await startSession();
    await inSequence(3, (index) =>
      repository().recordTurn(turn(session.id, { question: `q${index}`, answer: `a${index}` }))
    );

    const recent = await repository().getConversation(session.id, 2);

    expect(recent.map((message) => message.content)).toEqual(['q2', 'a2']);
  });

  it('hands the model only answered turns', async () => {
    const { session } = await startSession();
    await repository().recordTurn(turn(session.id, { question: 'Hi', answer: 'Hello' }));
    await repository().recordTurn(
      turn(session.id, { question: 'Pizza?', answer: 'Off topic', status: 'refused' })
    );
    await repository().recordTurn(
      turn(session.id, { question: 'Crash?', answer: 'boom', status: 'error', error: 'boom' })
    );

    expect(await repository().getModelContext(session.id, 20)).toEqual([
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Hello' },
    ]);
  });

  it('renames a session', async () => {
    const { visitor, session } = await startSession();

    await repository().renameSession(session.id, 'What is your stack?');

    expect(await repository().findSession(session.id, visitor.token)).toMatchObject({
      title: 'What is your stack?',
    });
  });

  it('purges conversations idle longer than the retention and visitors left with nothing', async () => {
    const { visitor: oldVisitor, session: oldSession } = await startSession();
    const { session: freshSession } = await startSession();
    await repository().recordTurn(turn(oldSession.id));
    await env.DB.prepare(
      "UPDATE chat_sessions SET created_at = '2020-01-01T00:00:00.000Z', last_message_at = '2020-01-01T00:00:00.000Z' WHERE id = ?"
    )
      .bind(oldSession.id)
      .run();

    const removed = await repository().purgeConversationsOlderThan(30);

    expect(removed).toBeGreaterThanOrEqual(1);
    const left = await env.DB.prepare(
      'SELECT (SELECT COUNT(*) FROM chat_sessions WHERE id = ?1) AS old_session, (SELECT COUNT(*) FROM chat_messages WHERE session_id = ?1) AS old_messages, (SELECT COUNT(*) FROM visitors WHERE token = ?2) AS old_visitor, (SELECT COUNT(*) FROM chat_sessions WHERE id = ?3) AS fresh_session'
    )
      .bind(oldSession.id, oldVisitor.token, freshSession.id)
      .first();
    expect(left).toEqual({ old_session: 0, old_messages: 0, old_visitor: 0, fresh_session: 1 });
  });
});
