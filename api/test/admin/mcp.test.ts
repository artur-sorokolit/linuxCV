import { beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { accessToken, adminRequest, GUEST_EMAIL } from './adminRequest';
import { clearAdminData } from './seed';
import { seedApplication, tracker } from './trackerFixture';

const THREAD = '19a1b2c3d4e5f607';

const rpcResponse = z.object({ result: z.unknown().optional(), error: z.unknown().optional() });

const toolResult = z.object({
  isError: z.boolean().optional(),
  content: z.array(z.object({ type: z.literal('text'), text: z.string() })).length(1),
});

const toolList = z.object({
  tools: z.array(z.object({ name: z.string(), inputSchema: z.looseObject({}) })),
});

const jsonBody = (text: string): unknown =>
  JSON.parse(text.startsWith('{') ? text : (/^data: (.*)$/m.exec(text)?.[1] ?? 'null'));

const rpc = async (method: string, params: Record<string, unknown> = {}) => {
  const response = await adminRequest('/mcp', {
    json: { jsonrpc: '2.0', id: 1, method, params },
    token: await accessToken({ email: GUEST_EMAIL }),
    headers: { accept: 'application/json, text/event-stream', origin: '', 'sec-fetch-site': '' },
  });
  expect(response.status).toBe(200);
  return rpcResponse.parse(jsonBody(await response.text()));
};

const callTool = async (name: string, args: Record<string, unknown> = {}) => {
  const { result } = await rpc('tools/call', { name, arguments: args });
  const { content, isError = false } = toolResult.parse(result);
  return { text: content[0].text, isError };
};

const callForData = async (name: string, args: Record<string, unknown> = {}): Promise<unknown> => {
  const { text, isError } = await callTool(name, args);
  expect(isError, text).toBe(false);
  return JSON.parse(text);
};

describe('tracker connector for Claude', () => {
  beforeEach(async () => {
    await clearAdminData();
  });

  it('introduces itself to a client that connects', async () => {
    const { result } = await rpc('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'claude', version: '1' },
    });

    expect(result).toMatchObject({
      serverInfo: { name: 'job-applications' },
      instructions: expect.stringContaining('get_tracker_guide'),
    });
  });

  it('describes the allowed values of every field to the client', async () => {
    const { tools } = toolList.parse((await rpc('tools/list')).result);

    const add = tools.find(({ name }) => name === 'add_applications');

    expect(JSON.stringify(add?.inputSchema)).toContain('No response');
    expect(JSON.stringify(add?.inputSchema)).toContain('Job board');
  });

  it('is closed without a sign-in', async () => {
    const response = await adminRequest('/mcp', {
      json: { jsonrpc: '2.0', id: 1, method: 'tools/list' },
      token: null,
    });

    expect(response.status).toBe(403);
  });

  it('finds a row by its email thread', async () => {
    const { id } = await seedApplication({ threadIds: [THREAD], notes: 'Remote' });
    await seedApplication({ company: 'Globex' });

    const found = await callForData('find_applications', { threadIds: [THREAD] });

    expect(found).toMatchObject({
      total: 1,
      applications: [{ id, company: 'Acme', notes: 'Remote', threadIds: [THREAD] }],
    });
  });

  it('returns a long list in parts', async () => {
    await seedApplication({ company: 'One', lastActivityOn: '2026-12-02' });
    await seedApplication({ company: 'Two', lastActivityOn: '2026-12-01' });

    const second = await callForData('find_applications', { limit: 1, offset: 1 });

    expect(second).toMatchObject({ total: 2, applications: [{ company: 'Two' }] });
  });

  it('adds a row on behalf of the person who is signed in', async () => {
    const added = await callForData('add_applications', {
      applications: [{ company: 'Acme', role: 'Engineer', appliedOn: '2026-12-01' }],
    });

    expect(added).toMatchObject([{ outcome: 'added', application: { status: 'Applied' } }]);
    expect((await tracker().changes({ limit: 1 }))[0].author).toEqual({
      email: GUEST_EMAIL,
      channel: 'claude',
    });
  });

  it('changes and clears fields and links the new email', async () => {
    const { id } = await seedApplication({ nextStep: 'Wait', notes: 'Remote' });

    await callForData('update_applications', {
      updates: [{ id, status: 'Rejected', nextStep: null, addThreadIds: [THREAD] }],
    });

    expect((await tracker().list())[0]).toMatchObject({
      status: 'Rejected',
      nextStep: null,
      notes: 'Remote',
      threadIds: [THREAD],
    });
  });

  it.each([
    ['an unknown status', { status: 'Ghosted' }],
    ['a date that does not exist', { lastActivityOn: '2026-02-30' }],
    ['a link that does not lead to Gmail', { gmailUrl: 'https://evil.example/mail' }],
    ['a misspelled field', { state: 'Offer' }],
  ])('refuses %s and says why', async (_case, fields) => {
    const { id } = await seedApplication();

    const { isError, text } = await callTool('update_applications', {
      updates: [{ id, ...fields }],
    });

    expect(isError).toBe(true);
    expect(text).toContain(Object.keys(fields)[0]);
    expect(await tracker().changes({ limit: 5 })).toHaveLength(1);
  });

  it('archives, restores and undoes', async () => {
    const { id } = await seedApplication();

    await callForData('archive_applications', { ids: [id] });
    expect(await callForData('find_applications', { archived: true })).toMatchObject({ total: 1 });

    await callForData('restore_applications', { ids: [id] });
    const changes = await callForData('list_changes', { limit: 1 });
    const [{ id: changeId }] = z.array(z.looseObject({ id: z.number() })).parse(changes);
    await callForData('undo_change', { changeId });

    expect(await tracker().list()).toEqual([]);
  });

  it('explains why an undo is not possible', async () => {
    const { isError, text } = await callTool('undo_change', { changeId: 999_999 });

    expect(isError).toBe(true);
    expect(text).toContain('does not exist');
  });

  it('hands out the rules together with the notes the owner keeps', async () => {
    await callForData('update_tracker_notes', { content: 'Reply to Globex on Monday' });

    const { text } = await callTool('get_tracker_guide');

    expect(text).toContain('One row is one vacancy');
    expect(text).toContain('Reply to Globex on Monday');
  });

  it('reports the totals', async () => {
    await seedApplication({ status: 'Interview' });

    expect(await callForData('get_tracker_summary')).toMatchObject({ tracked: 1, live: 1 });
  });
});
