import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { backUpDatabase } from '../src/backup/backUpDatabase';
import { restoreSql } from '../src/backup/restoreSql';
import { databaseSnapshotSchema } from '../src/backup/databaseSnapshot';
import { createDb } from '../src/infrastructure/db/createDb';
import { D1ApplicationRepository } from '../src/infrastructure/db/d1ApplicationRepository';
import { clearAdminData, seedContact, seedConversation } from './admin/seed';

const MORNING = new Date('2026-12-28T00:17:00.000Z');

const stored = async (day: string) => {
  const file = await env.BACKUPS.get(`database/${day}.json`);
  return file ? databaseSnapshotSchema.parse(await file.json()) : undefined;
};

const seedEverything = async () => {
  const applications = new D1ApplicationRepository(createDb(env));
  await applications.create(
    [
      {
        company: "O'Neil & Söhne",
        role: 'Розробник; "Senior"',
        status: 'Applied',
        appliedOn: '2026-12-01',
        lastActivityOn: null,
        nextStep: null,
        source: 'LinkedIn',
        gmailUrl: null,
        notes: "Line one\nLine two -- '); DROP TABLE applications;",
        threadIds: ['0123456789abcdef'],
      },
    ],
    { email: 'owner@example.com', channel: 'web' }
  );
  await seedConversation({
    title: 'Chat',
    lastMessageAt: '2026-12-20T10:00:00.000Z',
    isBot: true,
    turns: [{ question: 'Hi?', answer: 'Hello.' }],
  });
  await seedContact({ name: 'Ada', email: 'ada@example.com', message: 'Hello' });
};

describe('database backup', () => {
  beforeEach(async () => {
    await clearAdminData();
    const { objects } = await env.BACKUPS.list();
    await env.BACKUPS.delete(objects.map(({ key }) => key));
  });

  it('restores every table exactly as it was', async () => {
    await seedEverything();
    await backUpDatabase(env, MORNING);
    const before = await stored('2026-12-28');
    if (!before) {
      throw new Error('nothing was backed up');
    }

    await clearAdminData();
    await env.DB.batch(restoreSql(before).map((statement) => env.DB.prepare(statement)));

    await backUpDatabase(env, new Date('2026-12-29T00:17:00.000Z'));
    const after = await stored('2026-12-29');
    expect(before.tables.applications).toHaveLength(1);
    expect(before.tables.chat_messages).toHaveLength(2);
    expect(after?.tables).toEqual(before.tables);
  });

  it('restores rows listed before the rows they point to', async () => {
    await seedEverything();
    await backUpDatabase(env, MORNING);
    const tables = (await stored('2026-12-28'))?.tables ?? {};
    const childrenFirst = Object.fromEntries(
      Object.keys(tables)
        .sort()
        .map((name) => [name, tables[name]])
    );

    await clearAdminData();
    await env.DB.batch(
      restoreSql({ tables: childrenFirst }).map((statement) => env.DB.prepare(statement))
    );

    await backUpDatabase(env, new Date('2026-12-29T00:17:00.000Z'));
    expect(tables.application_changes).toHaveLength(1);
    expect((await stored('2026-12-29'))?.tables).toEqual(tables);
  });

  it('covers every table of the database', async () => {
    await backUpDatabase(env, MORNING);

    const { results } = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations'"
    ).all<{ name: string }>();
    expect(Object.keys((await stored('2026-12-28'))?.tables ?? {}).sort()).toEqual(
      results.map(({ name }) => name).sort()
    );
  });

  it('keeps the first copy of the day', async () => {
    expect(await backUpDatabase(env, MORNING)).toBe('saved');
    await seedEverything();

    expect(await backUpDatabase(env, new Date('2026-12-28T09:17:00.000Z'))).toBe('exists');
    expect((await stored('2026-12-28'))?.tables.applications).toEqual([]);
  });
});
