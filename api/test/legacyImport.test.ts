import { env } from 'cloudflare:workers';
import { beforeAll, describe, expect, it } from 'vitest';
import { toImportStatements } from '../scripts/legacyImport/importStatements';
import type { LegacyData } from '../scripts/legacyImport/legacyRows';

const at = (iso: string) => new Date(iso);

const legacy: LegacyData = {
  visitors: [
    {
      token: 'legacy-visitor',
      label: 'recruiter',
      ip_hash: 'aaaa1111bbbb2222',
      ua_browser: 'Firefox',
      ua_os: 'Linux',
      is_bot: true,
      country: 'UA',
      first_seen: at('2026-01-02T03:04:05.678Z'),
      last_seen: at('2026-01-02T03:10:00.000Z'),
    },
  ],
  chatSessions: [
    {
      id: 'legacy-session',
      visitor_token: 'legacy-visitor',
      title: 'Artur\'s "stack"',
      model: 'some/model:free',
      ip_hash: 'aaaa1111bbbb2222',
      message_count: 2,
      created_at: at('2026-01-02T03:05:00.000Z'),
      last_message_at: at('2026-01-02T03:06:00.000Z'),
    },
  ],
  chatMessages: [
    {
      id: 41,
      session_id: 'legacy-session',
      seq: 1,
      role: 'user',
      content: "What's your stack?\nAnd why?",
      status: 'error',
      model: 'some/model:free',
      model_used: null,
      error: null,
      latency_ms: null,
      created_at: at('2026-01-02T03:05:30.000Z'),
    },
    {
      id: 42,
      session_id: 'legacy-session',
      seq: 2,
      role: 'assistant',
      content: '',
      status: 'error',
      model: 'some/model:free',
      model_used: null,
      error: 'upstream timeout',
      latency_ms: 15000,
      created_at: at('2026-01-02T03:06:00.000Z'),
    },
  ],
  contacts: [
    {
      id: 5,
      name: 'Ada',
      email: 'ada@example.com',
      message: "It's me.\nLet's talk.",
      created_at: at('2026-01-03T00:00:00.000Z'),
    },
  ],
  webVitals: [
    {
      id: 77,
      created_at: at('2026-01-04T00:00:00.000Z'),
      metric_id: 'v5-legacy-1',
      path: '/',
      device: 'desktop',
      metric: 'LCP',
      value: 1234.5,
      rating: 'good',
      navigation_type: 'navigate',
    },
  ],
};

const firstRow = (query: string) => env.DB.prepare(query).first();

describe('legacy data import', () => {
  beforeAll(async () => {
    await env.DB.batch(toImportStatements(legacy).map((statement) => env.DB.prepare(statement)));
  });

  it('imports every row into the D1 schema', async () => {
    expect(
      await firstRow(
        `SELECT (SELECT count(*) FROM visitors) AS visitors,
                (SELECT count(*) FROM chat_sessions) AS sessions,
                (SELECT count(*) FROM chat_messages) AS messages,
                (SELECT count(*) FROM contacts) AS contacts,
                (SELECT count(*) FROM web_vitals) AS vitals`
      )
    ).toEqual({ visitors: 1, sessions: 1, messages: 2, contacts: 1, vitals: 1 });
  });

  it('writes times in the D1 text format', async () => {
    expect(await firstRow('SELECT first_seen, last_seen FROM visitors')).toEqual({
      first_seen: '2026-01-02T03:04:05.678Z',
      last_seen: '2026-01-02T03:10:00.000Z',
    });
  });

  it('keeps the turn outcome on the answer only', async () => {
    const { results } = await env.DB.prepare(
      'SELECT role, status FROM chat_messages ORDER BY seq'
    ).all();

    expect(results).toEqual([
      { role: 'user', status: null },
      { role: 'assistant', status: 'error' },
    ]);
  });

  it('moves the visitor label to the note and stores the bot flag as a number', async () => {
    expect(await firstRow('SELECT note, is_bot FROM visitors')).toEqual({
      note: 'recruiter',
      is_bot: 1,
    });
  });

  it('gives legacy contacts a placeholder address hash', async () => {
    expect(await firstRow('SELECT ip_hash FROM contacts')).toEqual({ ip_hash: 'unknown' });
  });

  it('keeps quotes and line breaks in text intact', async () => {
    expect(await firstRow('SELECT content FROM chat_messages WHERE seq = 1')).toEqual({
      content: "What's your stack?\nAnd why?",
    });
    expect(await firstRow('SELECT title FROM chat_sessions')).toEqual({
      title: 'Artur\'s "stack"',
    });
  });

  it('keeps the original ids', async () => {
    expect(await firstRow('SELECT id FROM contacts')).toEqual({ id: 5 });
    expect(await firstRow('SELECT max(id) AS id FROM chat_messages')).toEqual({ id: 42 });
    expect(await firstRow('SELECT id, value FROM web_vitals')).toEqual({ id: 77, value: 1234.5 });
  });
});
