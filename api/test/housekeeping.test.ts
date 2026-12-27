import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { allChatSuggestions } from '../../shared/data/chatSuggestions';
import type { LLMProvider } from '../src/chat/chatTypes';
import { housekeeping } from '../src/housekeeping';
import type { SettingsReader } from '../src/ports/settingsStore';
import { DEFAULT_SETTINGS } from '../src/settings/siteSettings';

const DAY_MS = 24 * 60 * 60 * 1000;

const answeringProvider = () => {
  const chatStream = vi.fn<LLMProvider['chatStream']>(async (question) => ({
    modelUsed: 'vendor/model:free',
    text: (async function* () {
      yield `Answer to ${question}`;
    })(),
  }));
  return { provider: { chatStream }, chatStream };
};

const { provider } = answeringProvider();

const keepingDays = (chatRetentionDays: number): SettingsReader => ({
  load: async () => ({ ...DEFAULT_SETTINGS, chatRetentionDays }),
});

const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();

const seedRateEvent = (key: string, createdAt: string) =>
  env.DB.prepare('INSERT INTO rate_events (bucket, key, created_at) VALUES (?, ?, ?)')
    .bind('chat', key, createdAt)
    .run();

const seedConversation = async (token: string, createdAt: string) => {
  const sessionId = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO visitors (token, ip_hash, is_bot, first_seen, last_seen) VALUES (?, ?, 0, ?, ?)'
    ).bind(token, 'abcdef0123456789', createdAt, createdAt),
    env.DB.prepare(
      'INSERT INTO chat_sessions (id, visitor_token, title, model, message_count, created_at) VALUES (?, ?, ?, ?, 0, ?)'
    ).bind(sessionId, token, 'Old chat', 'model', createdAt),
  ]);
  return sessionId;
};

const countWhere = async (table: string, column: string, value: string) => {
  const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${column} = ?`)
    .bind(value)
    .first<{ n: number }>();
  return row?.n;
};

describe('housekeeping', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('drops rate counters older than a day and keeps recent ones', async () => {
    const key = crypto.randomUUID();
    await seedRateEvent(key, daysAgo(2));
    await seedRateEvent(key, daysAgo(0));

    await housekeeping(env, provider, keepingDays(0));

    expect(await countWhere('rate_events', 'key', key)).toBe(1);
  });

  it('keeps every conversation when retention is zero', async () => {
    const token = crypto.randomUUID();
    const sessionId = await seedConversation(token, daysAgo(400));

    await housekeeping(env, provider, keepingDays(0));

    expect(await countWhere('chat_sessions', 'id', sessionId)).toBe(1);
  });

  it('removes conversations past the retention period', async () => {
    const oldToken = crypto.randomUUID();
    const freshToken = crypto.randomUUID();
    const oldSession = await seedConversation(oldToken, daysAgo(40));
    const freshSession = await seedConversation(freshToken, daysAgo(1));

    await housekeeping(env, provider, keepingDays(30));

    expect(await countWhere('chat_sessions', 'id', oldSession)).toBe(0);
    expect(await countWhere('visitors', 'token', oldToken)).toBe(0);
    expect(await countWhere('chat_sessions', 'id', freshSession)).toBe(1);
  });

  it('still purges rate counters when the conversation purge fails', async () => {
    const key = crypto.randomUUID();
    await seedRateEvent(key, daysAgo(3));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await housekeeping(env, provider, { load: () => Promise.reject(new Error('d1 down')) });

    expect(await countWhere('rate_events', 'key', key)).toBe(0);
  });

  it('backs the database up before it removes old conversations', async () => {
    const { objects } = await env.BACKUPS.list();
    await env.BACKUPS.delete(objects.map(({ key }) => key));
    const sessionId = await seedConversation(crypto.randomUUID(), daysAgo(40));

    await housekeeping(env, provider, keepingDays(30));

    const [backup] = (await env.BACKUPS.list()).objects;
    const file = await env.BACKUPS.get(backup.key);
    expect(await countWhere('chat_sessions', 'id', sessionId)).toBe(0);
    expect(await file?.text()).toContain(sessionId);
  });

  it('fills the missing suggestion answers once and then asks the model nothing', async () => {
    const fresh = answeringProvider();
    await env.DB.prepare('DELETE FROM answer_cache').run();

    await housekeeping(env, fresh.provider, keepingDays(0));
    const callsAfterFirstRun = fresh.chatStream.mock.calls.length;
    await housekeeping(env, fresh.provider, keepingDays(0));

    const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM answer_cache').first<{
      n: number;
    }>();
    expect(row?.n).toBe(allChatSuggestions.length);
    expect(callsAfterFirstRun).toBe(allChatSuggestions.length);
    expect(fresh.chatStream).toHaveBeenCalledTimes(allChatSuggestions.length);
  });
});
