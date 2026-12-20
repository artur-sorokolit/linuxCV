import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminRequest } from './adminRequest';
import { clearAdminData, seedConversation } from './seed';

const reviewOf = (sessionId: string) =>
  env.DB.prepare('SELECT reviewed_at, owner_note FROM chat_sessions WHERE id = ?')
    .bind(sessionId)
    .first<{ reviewed_at: string | null; owner_note: string | null }>();

const seedThree = async () => ({
  calm: await seedConversation({
    title: 'Calm chat',
    lastMessageAt: '2026-12-18T10:00:00.000Z',
    turns: [{ question: 'What stack does Artur use?', answer: 'TypeScript and React.' }],
  }),
  refused: await seedConversation({
    title: 'Off topic',
    lastMessageAt: '2026-12-19T10:00:00.000Z',
    turns: [{ question: 'Write me a poem', answer: 'I only talk about Artur.', status: 'refused' }],
  }),
  broken: await seedConversation({
    title: 'Broken model',
    lastMessageAt: '2026-12-20T10:00:00.000Z',
    turns: [{ question: 'Where did Artur study?', answer: 'upstream 502', status: 'error' }],
  }),
});

describe('admin chat sessions', () => {
  beforeEach(async () => {
    await clearAdminData();
  });

  it('lists every conversation newest first with its first question', async () => {
    await seedThree();

    const page = await (await adminRequest('/sessions')).text();

    const positions = [
      'Where did Artur study?',
      'Write me a poem',
      'What stack does Artur use?',
    ].map((question) => page.indexOf(question));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('shows only conversations with refused or failed answers under problems', async () => {
    await seedThree();

    const page = await (await adminRequest('/sessions?filter=problems')).text();

    expect(page).toContain('Write me a poem');
    expect(page).toContain('Where did Artur study?');
    expect(page).not.toContain('What stack does Artur use?');
  });

  it('hides reviewed conversations under not reviewed', async () => {
    const { calm } = await seedThree();
    await adminRequest(`/sessions/${calm}/review`, { form: { reviewed: 'on', note: '' } });

    const page = await (await adminRequest('/sessions?filter=unreviewed')).text();

    expect(page).not.toContain('What stack does Artur use?');
    expect(page).toContain('Write me a poem');
  });

  it('shows the whole dialogue with the status and model of every answer', async () => {
    const sessionId = await seedConversation({
      title: 'Two turns',
      lastMessageAt: '2026-12-20T09:00:00.000Z',
      turns: [
        { question: 'Hi', answer: 'Hello, ask me about Artur.', modelUsed: 'vendor/fast' },
        { question: 'Cook pasta?', answer: 'I only talk about Artur.', status: 'refused' },
      ],
    });

    const page = await (await adminRequest(`/sessions/${sessionId}`)).text();

    expect(page).toContain('Hello, ask me about Artur.');
    expect(page).toContain('vendor/fast');
    expect(page).toContain('refused');
    expect(page.indexOf('Hi')).toBeLessThan(page.indexOf('Cook pasta?'));
  });

  it('escapes what visitors typed instead of running it', async () => {
    const sessionId = await seedConversation({
      title: 'Attack',
      lastMessageAt: '2026-12-20T09:00:00.000Z',
      turns: [{ question: '<script>alert(1)</script>', answer: 'No.' }],
    });

    const page = await (await adminRequest(`/sessions/${sessionId}`)).text();

    expect(page).not.toContain('<script>alert(1)</script>');
    expect(page).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('saves the review mark and the note, then returns to the conversation', async () => {
    const { calm } = await seedThree();

    const response = await adminRequest(`/sessions/${calm}/review`, {
      form: { reviewed: 'on', note: 'Good answer, keep the prompt' },
    });

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(`/sessions/${calm}`);
    expect(await reviewOf(calm)).toEqual({
      reviewed_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      owner_note: 'Good answer, keep the prompt',
    });
  });

  it('clears the review mark and an empty note', async () => {
    const { calm } = await seedThree();
    await adminRequest(`/sessions/${calm}/review`, { form: { reviewed: 'on', note: 'x' } });

    await adminRequest(`/sessions/${calm}/review`, { form: { note: '  ' } });

    expect(await reviewOf(calm)).toEqual({ reviewed_at: null, owner_note: null });
  });

  it('answers 404 for a conversation that does not exist', async () => {
    const response = await adminRequest(`/sessions/${crypto.randomUUID()}`);

    expect(response.status).toBe(404);
  });
});
