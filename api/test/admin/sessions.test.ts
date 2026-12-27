import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { adminRequest } from './adminRequest';
import { clearAdminData, seedConversation, type SeedConversation } from './seed';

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

  it('marks each conversation with its own problems, visitor and review', async () => {
    const { refused } = await seedThree();
    await adminRequest(`/sessions/${refused}/review`, { form: { reviewed: 'on', note: 'Fine' } });

    const page = await (await adminRequest('/sessions')).text();
    const [broken, offTopic, calm] = [
      ...page.matchAll(/<td class="date">.*?<\/td>(.*?)<\/tr>/gs),
    ].map(([, row]) =>
      row
        .replaceAll(/<[^>]+>/g, ' ')
        .replaceAll(/\s+/g, ' ')
        .trim()
    );

    expect(broken).toBe('Where did Artur study? 2 1 failed UA, Firefox, Linux');
    expect(offTopic).toBe('Write me a poem Note: Fine 2 1 refused UA, Firefox, Linux Reviewed');
    expect(calm).toBe('What stack does Artur use? 2 UA, Firefox, Linux');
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

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

const chat = (question: string, extra: Partial<SeedConversation> = {}) =>
  seedConversation({
    title: 'Chat',
    lastMessageAt: daysAgo(1),
    turns: [{ question, answer: 'An answer.' }],
    ...extra,
  });

const questionsOn = async (query: string): Promise<string[]> => {
  const page = await (await adminRequest(`/sessions${query}`)).text();
  return [...page.matchAll(/<a class="lead"[^>]*>([^<]*)<\/a>/g)].map(([, question]) => question);
};

const shownCount = async (query: string): Promise<string | undefined> =>
  (await (await adminRequest(`/sessions${query}`)).text()).match(/<output>([^<]*)<\/output>/)?.[1];

describe('admin chat session filters', () => {
  beforeEach(async () => {
    await clearAdminData();
  });

  it('separates refused answers from failed ones and accepts both at once', async () => {
    await seedThree();

    expect(await questionsOn('?answers=refused')).toEqual(['Write me a poem']);
    expect(await questionsOn('?answers=error')).toEqual(['Where did Artur study?']);
    expect(await questionsOn('?answers=refused&answers=error')).toEqual([
      'Where did Artur study?',
      'Write me a poem',
    ]);
  });

  it('hides reviewed conversations when only unreviewed ones are wanted', async () => {
    const { calm } = await seedThree();
    await adminRequest(`/sessions/${calm}/review`, { form: { reviewed: 'on', note: '' } });

    expect(await questionsOn('?unreviewed=on')).toEqual([
      'Where did Artur study?',
      'Write me a poem',
    ]);
  });

  it('separates people from bots', async () => {
    await chat('Human question');
    await chat('Crawler question', { isBot: true });

    expect(await questionsOn('?visitors=people')).toEqual(['Human question']);
    expect(await questionsOn('?visitors=bots')).toEqual(['Crawler question']);
  });

  it('keeps only conversations active within the chosen period', async () => {
    await chat('This week', { lastMessageAt: daysAgo(3) });
    await chat('This month', { lastMessageAt: daysAgo(20) });
    await chat('Long ago', { lastMessageAt: daysAgo(60) });

    expect(await questionsOn('?days=7')).toEqual(['This week']);
    expect(await questionsOn('?days=30')).toEqual(['This week', 'This month']);
  });

  it.each([
    ['a question', 'salary'],
    ['an answer', 'NESTJS'],
    ['the title', 'offer talk'],
    ['the owner note', 'call back'],
    ['Ukrainian text in another case', 'який'],
    ['text with wildcard characters', '100%'],
  ])('finds a conversation by %s', async (_place, search) => {
    const wanted = await chat('Який SALARY, 100% remote?', {
      title: 'Offer talk',
      turns: [{ question: 'Який SALARY, 100% remote?', answer: 'He knows NestJS.' }],
    });
    await adminRequest(`/sessions/${wanted}/review`, { form: { note: 'Call back on Monday' } });
    await chat('Something else, 1000 words');

    expect(await questionsOn(`?search=${encodeURIComponent(search)}`)).toEqual([
      'Який SALARY, 100% remote?',
    ]);
  });

  it('finds a long phrase', async () => {
    const phrase = 'розкажи детально про досвід роботи з розподіленими системами';
    await chat(`Привіт, ${phrase}`);

    expect(await questionsOn(`?search=${encodeURIComponent(phrase)}`)).toHaveLength(1);
  });

  it('combines filters and counts what matches', async () => {
    await chat('Human stack question');
    await chat('Bot stack question', { isBot: true });
    await chat('Human study question');

    expect(await questionsOn('?visitors=people&search=stack')).toEqual(['Human stack question']);
    expect(await shownCount('?visitors=people&search=stack')).toBe('1 conversation');
    expect(await shownCount('')).toBe('3 conversations');
  });

  it('ignores values it does not know', async () => {
    await chat('Anything');

    expect(
      await questionsOn('?visitors=aliens&days=soon&answers=ok&unreviewed=maybe&page=-1')
    ).toEqual(['Anything']);
  });

  it('shows the chosen filters in the form', async () => {
    const page = await (
      await adminRequest('/sessions?search=stack&visitors=bots&days=7&answers=error&unreviewed=on')
    ).text();

    expect(page).toMatch(/<input[^>]*name="search"[^>]*value="stack"/);
    expect(page).toMatch(/<option value="bots" selected/);
    expect(page).toMatch(/<option value="7" selected/);
    expect(page).toMatch(/<input[^>]*value="error"[^>]*checked/);
    expect(page).not.toMatch(/<input[^>]*value="refused"[^>]*checked/);
    expect(page).toMatch(/<input[^>]*name="unreviewed"[^>]*checked/);
  });

  it('keeps the filters when moving between pages', async () => {
    await Promise.all(
      Array.from({ length: 51 }, (_, index) => chat(`Stack question ${index}`, { isBot: true }))
    );
    await chat('Human stack question');

    const first = await (await adminRequest('/sessions?visitors=bots&search=stack')).text();
    const older = first.match(/href="([^"]*)">Older/)?.[1]?.replaceAll('&amp;', '&') ?? '';

    expect(older).toBe('/sessions?visitors=bots&search=stack&page=1');
    expect(first).toContain('51 conversations');
    expect(await questionsOn(older.replace('/sessions', ''))).toHaveLength(1);
  });
});
