import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

const at = (minutes: number) => new Date(Date.UTC(2026, 11, 1, 12, minutes)).toISOString();

const addVisitor = (token: string) =>
  env.DB.prepare(
    "INSERT INTO visitors (token, ip_hash, ua_browser, ua_os, country) VALUES (?, 'hash-1', 'Firefox', 'Linux', 'UA')"
  )
    .bind(token)
    .run();

const addSession = (id: string, visitorToken: string, createdAt: string, title = 'Stack') =>
  env.DB.prepare(
    "INSERT INTO chat_sessions (id, visitor_token, title, model, ip_hash, created_at) VALUES (?, ?, ?, 'model-a', 'hash-1', ?)"
  )
    .bind(id, visitorToken, title, createdAt)
    .run();

interface Turn {
  question: string;
  answer: string;
  status?: 'ok' | 'refused' | 'error';
  latencyMs?: number;
}

const addTurns = async (sessionId: string, turns: Turn[]) => {
  const statements = turns.flatMap((turn, index) => [
    env.DB.prepare(
      "INSERT INTO chat_messages (session_id, seq, role, content) VALUES (?, ?, 'user', ?)"
    ).bind(sessionId, index * 2 + 1, turn.question),
    env.DB.prepare(
      "INSERT INTO chat_messages (session_id, seq, role, content, status, model, model_used, error, latency_ms) VALUES (?, ?, 'assistant', ?, ?, 'model-a', 'model-a', ?, ?)"
    ).bind(
      sessionId,
      index * 2 + 2,
      turn.answer,
      turn.status ?? 'ok',
      turn.status === 'error' ? turn.answer : null,
      turn.latencyMs ?? 1200
    ),
  ]);
  await env.DB.batch([
    ...statements,
    env.DB.prepare(
      'UPDATE chat_sessions SET message_count = ?, last_message_at = created_at WHERE id = ?'
    ).bind(turns.length * 2, sessionId),
  ]);
};

const conversation = async (turns: Turn[]) => {
  const token = crypto.randomUUID();
  const sessionId = crypto.randomUUID();
  await addVisitor(token);
  await addSession(sessionId, token, at(0));
  await addTurns(sessionId, turns);
  return { token, sessionId };
};

describe('chat tables', () => {
  it('refuses a second message with the same number in one session', async () => {
    const { sessionId } = await conversation([{ question: 'Hi', answer: 'Hello' }]);

    await expect(
      env.DB.prepare(
        "INSERT INTO chat_messages (session_id, seq, role, content) VALUES (?, 1, 'user', 'again')"
      )
        .bind(sessionId)
        .run()
    ).rejects.toThrow(/UNIQUE/);
  });

  it('keeps the outcome on the answer only', async () => {
    const { sessionId } = await conversation([]);

    await expect(
      env.DB.prepare(
        "INSERT INTO chat_messages (session_id, seq, role, content, status) VALUES (?, 1, 'user', 'Hi', 'ok')"
      )
        .bind(sessionId)
        .run()
    ).rejects.toThrow(/CHECK/);
    await expect(
      env.DB.prepare(
        "INSERT INTO chat_messages (session_id, seq, role, content) VALUES (?, 2, 'assistant', 'Hello')"
      )
        .bind(sessionId)
        .run()
    ).rejects.toThrow(/CHECK/);
  });

  it('removes the messages and sessions of a deleted visitor', async () => {
    const { token, sessionId } = await conversation([{ question: 'Hi', answer: 'Hello' }]);

    await env.DB.prepare('DELETE FROM visitors WHERE token = ?').bind(token).run();

    const left = await env.DB.prepare(
      'SELECT (SELECT COUNT(*) FROM chat_sessions WHERE id = ?1) AS sessions, (SELECT COUNT(*) FROM chat_messages WHERE session_id = ?1) AS messages'
    )
      .bind(sessionId)
      .first();
    expect(left).toEqual({ sessions: 0, messages: 0 });
  });
});

describe('review views', () => {
  it('v_conversations shows the first question, all questions and refused turns', async () => {
    const { sessionId } = await conversation([
      { question: 'What is your stack?', answer: 'TypeScript' },
      { question: 'Best pizza?', answer: 'I only talk about Artur', status: 'refused' },
    ]);

    const row = await env.DB.prepare(
      'SELECT first_question, all_questions, refused_turns, message_count, country, reviewed_at FROM v_conversations WHERE id = ?'
    )
      .bind(sessionId)
      .first();

    expect(row).toEqual({
      first_question: 'What is your stack?',
      all_questions: 'What is your stack? | Best pizza?',
      refused_turns: 1,
      message_count: 4,
      country: 'UA',
      reviewed_at: null,
    });
  });

  it('v_messages gives a question the status of its answer', async () => {
    const { sessionId } = await conversation([
      { question: 'Best pizza?', answer: 'Off topic', status: 'refused' },
    ]);

    const { results } = await env.DB.prepare(
      'SELECT seq, role, status FROM v_messages WHERE session_id = ? ORDER BY seq'
    )
      .bind(sessionId)
      .all();

    expect(results).toEqual([
      { seq: 1, role: 'user', status: 'refused' },
      { seq: 2, role: 'assistant', status: 'refused' },
    ]);
  });

  it('v_messages shows the model and latency on the answer that produced them', async () => {
    const { sessionId } = await conversation([
      { question: 'Stack?', answer: 'TypeScript', latencyMs: 3400 },
    ]);

    const { results } = await env.DB.prepare(
      'SELECT role, model_used, latency_ms FROM v_messages WHERE session_id = ? ORDER BY seq'
    )
      .bind(sessionId)
      .all();

    expect(results).toEqual([
      { role: 'user', model_used: null, latency_ms: null },
      { role: 'assistant', model_used: 'model-a', latency_ms: 3400 },
    ]);
  });

  it('v_transcript reads the exchange in order and marks turns that were not ok', async () => {
    const { sessionId } = await conversation([
      { question: 'Hi', answer: 'Hello' },
      { question: 'Pizza?', answer: 'Off topic', status: 'refused' },
    ]);

    const row = await env.DB.prepare('SELECT dialogue FROM v_transcript WHERE session_id = ?')
      .bind(sessionId)
      .first<{ dialogue: string }>();

    expect(row?.dialogue).toBe(
      'Q: Hi\n\nA: Hello\n\nQ (refused): Pizza?\n\nA (refused): Off topic'
    );
  });

  it('v_visits joins sessions less than 30 minutes apart into one visit', async () => {
    const token = crypto.randomUUID();
    await addVisitor(token);
    await addSession(crypto.randomUUID(), token, at(0), 'First');
    await addSession(crypto.randomUUID(), token, at(20), 'Second');
    await addSession(crypto.randomUUID(), token, at(90), 'Later');

    const { results } = await env.DB.prepare(
      'SELECT visit_no, sessions, titles FROM v_visits WHERE visitor_token = ? ORDER BY visit_no'
    )
      .bind(token)
      .all();

    expect(results).toEqual([
      { visit_no: 1, sessions: 2, titles: 'First | Second' },
      { visit_no: 2, sessions: 1, titles: 'Later' },
    ]);
  });

  it('v_answer_problems lists refused, failed and slow answers with their question', async () => {
    const { sessionId } = await conversation([
      { question: 'Fine?', answer: 'Yes' },
      { question: 'Pizza?', answer: 'Off topic', status: 'refused' },
      { question: 'Crash?', answer: 'Provider timeout', status: 'error' },
      { question: 'Slow?', answer: 'Eventually', latencyMs: 20000 },
    ]);

    const { results } = await env.DB.prepare(
      'SELECT question, answer, problem FROM v_answer_problems WHERE session_id = ? ORDER BY seq'
    )
      .bind(sessionId)
      .all();

    expect(results).toEqual([
      { question: 'Pizza?', answer: 'Off topic', problem: 'refused' },
      { question: 'Crash?', answer: 'Provider timeout', problem: 'error' },
      { question: 'Slow?', answer: 'Eventually', problem: 'slow' },
    ]);
  });
});
