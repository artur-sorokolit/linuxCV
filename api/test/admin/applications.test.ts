import { beforeEach, describe, expect, it } from 'vitest';
import { accessToken, adminRequest, GUEST_EMAIL } from './adminRequest';
import { clearAdminData } from './seed';
import { seedApplication, tracker } from './trackerFixture';

const tableRows = async (): Promise<unknown> => (await adminRequest('/applications/rows')).json();

const pageText = async (path: string) => (await adminRequest(path)).text();

const latestChange = async () => (await tracker().changes({ limit: 1 }))[0];

describe('applications table', () => {
  beforeEach(async () => {
    await clearAdminData();
  });

  it('is the first thing the panel opens', async () => {
    const response = await adminRequest('/');

    expect(response.headers.get('location')).toBe('/applications');
  });

  it('gives the table every column of an application', async () => {
    const { id } = await seedApplication({
      company: 'Globex',
      role: 'Rust Developer',
      status: 'In contact',
      appliedOn: '2026-12-01',
      lastActivityOn: '2026-12-05',
      nextStep: 'Call Sam',
      source: 'Agency',
      gmailUrl: 'https://mail.google.com/mail/#all/19a1b2c3d4e5f607',
      notes: 'Remote',
      threadIds: ['19a1b2c3d4e5f607', '19a1b2c3d4e5f608'],
    });

    expect(await tableRows()).toEqual([
      {
        id,
        company: 'Globex',
        role: 'Rust Developer',
        status: 'In contact',
        appliedOn: '2026-12-01',
        lastActivityOn: '2026-12-05',
        idleDays: expect.any(Number),
        nextStep: 'Call Sam',
        source: 'Agency',
        gmailUrl: 'https://mail.google.com/mail/#all/19a1b2c3d4e5f607',
        notes: 'Remote',
        threadIds: '19a1b2c3d4e5f607, 19a1b2c3d4e5f608',
        quiet: false,
        repeated: false,
      },
    ]);
  });

  it('marks applications that wait for an answer for too long', async () => {
    await seedApplication({ company: 'Waiting', lastActivityOn: '2026-01-01' });
    await seedApplication({
      company: 'Finished',
      lastActivityOn: '2026-01-01',
      status: 'Rejected',
    });

    expect(await tableRows()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ company: 'Waiting', quiet: true }),
        expect.objectContaining({ company: 'Finished', quiet: false }),
      ])
    );
  });

  it('marks possible duplicates', async () => {
    await seedApplication({ company: 'Twin', role: 'Engineer' });
    await seedApplication({ company: 'twin', role: 'engineer' });
    await seedApplication({ company: 'Single' });

    expect(await tableRows()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ company: 'Twin', repeated: true }),
        expect.objectContaining({ company: 'twin', repeated: true }),
        expect.objectContaining({ company: 'Single', repeated: false }),
      ])
    );
  });

  it('loads its own scripts and styles and talks to its own server only', async () => {
    const page = await adminRequest('/applications');
    const policy = page.headers.get('content-security-policy');
    const paths = [...(await page.text()).matchAll(/"(\/assets\/[^"]+)"/g)].map(([, path]) => path);

    expect(policy).toContain("script-src 'self'");
    expect(policy).toContain("connect-src 'self'");
    expect(paths).toHaveLength(2);
    for (const path of paths) {
      const asset = await adminRequest(path);
      expect(asset.headers.get('content-type')).toMatch(/^text\/(javascript|css)/);
    }
  });

  it('answers 404 for an unknown asset', async () => {
    expect((await adminRequest('/assets/other.js')).status).toBe(404);
  });

  describe('adding a row', () => {
    const form = {
      company: 'Acme',
      role: 'Engineer',
      status: 'Applied',
      appliedOn: '2026-12-01',
      source: '',
      nextStep: '',
      gmailUrl: '',
      notes: '',
    };

    it('stores the form, with the date of applying as the first activity', async () => {
      const response = await adminRequest('/applications', { form });

      expect(response.status).toBe(303);
      expect((await tracker().list())[0]).toMatchObject({
        company: 'Acme',
        appliedOn: '2026-12-01',
        lastActivityOn: '2026-12-01',
        source: null,
        notes: null,
      });
    });

    it('explains what is wrong with the form', async () => {
      const response = await adminRequest('/applications', { form: { ...form, company: ' ' } });

      expect(response.status).toBe(400);
      expect(await response.text()).toContain('company');
      expect(await tracker().list()).toEqual([]);
    });

    it('asks before adding the same vacancy again', async () => {
      await seedApplication();

      const refused = await adminRequest('/applications', { form });
      expect(refused.status).toBe(409);
      expect(await refused.text()).toContain('already in the table');

      await adminRequest('/applications', { form: { ...form, allowDuplicate: 'on' } });
      expect(await tracker().list()).toHaveLength(2);
    });
  });

  describe('editing a cell', () => {
    it('saves the value, returns the fresh row and records the author', async () => {
      const { id } = await seedApplication();

      const response = await adminRequest(`/applications/${id}`, {
        method: 'PATCH',
        json: { status: 'Interview' },
        token: await accessToken({ email: GUEST_EMAIL }),
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ id, status: 'Interview' });
      expect((await latestChange()).author).toEqual({ email: GUEST_EMAIL, channel: 'web' });
    });

    it.each([
      ['notes', 'Remote', null],
      ['lastActivityOn', '2026-12-01', null],
      ['threadIds', ['19a1b2c3d4e5f607'], []],
    ] as const)('clears %s when the cell is emptied', async (field, value, cleared) => {
      const { id } = await seedApplication({ [field]: value });

      await adminRequest(`/applications/${id}`, { method: 'PATCH', json: { [field]: '' } });

      expect((await tracker().list())[0][field]).toEqual(cleared);
    });

    it('accepts thread ids separated by commas', async () => {
      const { id } = await seedApplication();

      await adminRequest(`/applications/${id}`, {
        method: 'PATCH',
        json: { threadIds: '19a1b2c3d4e5f607, 19a1b2c3d4e5f608' },
      });

      expect((await tracker().list())[0].threadIds).toEqual([
        '19a1b2c3d4e5f607',
        '19a1b2c3d4e5f608',
      ]);
    });

    it.each([
      ['an empty company', { company: ' ' }, 'company: cannot be empty'],
      ['an unknown status', { status: 'Ghosted' }, 'status'],
      ['a script link', { gmailUrl: 'javascript:alert(1)' }, 'gmailUrl'],
      ['a column that cannot be edited', { archivedAt: '2026-12-01' }, 'archivedAt'],
    ])('refuses %s with a readable reason', async (_case, json, reason) => {
      const { id } = await seedApplication();

      const response = await adminRequest(`/applications/${id}`, { method: 'PATCH', json });

      expect(response.status).toBe(400);
      expect(await response.text()).toContain(reason);
      expect(await tracker().changes({ limit: 5 })).toHaveLength(1);
    });

    it('answers 404 for a row that does not exist', async () => {
      const response = await adminRequest('/applications/999999', {
        method: 'PATCH',
        json: { status: 'Offer' },
      });

      expect(response.status).toBe(404);
    });
  });

  it('refreshes the totals separately', async () => {
    await seedApplication({ status: 'Offer' });

    const summary = await pageText('/applications/summary');

    expect(summary).toMatch(/^<section/);
    expect(summary).toContain('Live conversations');
  });

  it('moves a row to the archive and back', async () => {
    const { id } = await seedApplication({ company: 'Globex' });

    const archived = await adminRequest(`/applications/${id}/archive`, {
      method: 'PUT',
      headers: { 'sec-fetch-site': 'same-origin' },
    });
    expect(archived.status).toBe(204);
    expect(await tableRows()).toEqual([]);
    expect(await pageText('/applications/archive')).toContain('Globex');

    await adminRequest(`/applications/${id}/restore`, { form: {} });
    expect(await tableRows()).toHaveLength(1);
  });

  it('takes a row back from the archive when the move is undone', async () => {
    const { id } = await seedApplication();
    await tracker().archive([id]);

    await adminRequest(`/applications/${id}/archive`, {
      method: 'DELETE',
      headers: { 'sec-fetch-site': 'same-origin' },
    });

    expect(await tableRows()).toHaveLength(1);
  });

  describe('history', () => {
    it('shows text from an email as text, never as markup', async () => {
      const { id } = await seedApplication();
      await tracker().update([{ id, patch: { notes: '<img src=x onerror=alert(1)>' } }]);

      const page = await pageText('/applications/history');

      expect(page).not.toContain('<img');
      expect(page).toContain('&lt;img');
    });

    it('tells who changed what and returns the old value on request', async () => {
      const { id } = await seedApplication({ status: 'Applied' });
      await tracker().update([{ id, patch: { status: 'Rejected' } }]);

      const history = await pageText(`/applications/history?application=${id}`);
      expect(history).toContain('Applied');
      expect(history).toContain('Rejected');

      const { id: changeId } = await latestChange();
      const undone = await adminRequest(`/applications/changes/${changeId}/undo`, { form: {} });
      expect(undone.headers.get('location')).toBe('/applications/history');
      expect((await tracker().list())[0].status).toBe('Applied');
    });
  });
});

describe('Claude connection page', () => {
  beforeEach(async () => {
    await clearAdminData();
  });

  it('gives the connector address and a ready prompt', async () => {
    const page = await pageText('/claude');

    expect(page).toContain('https://admin.test/mcp');
    expect(page).toContain('get_tracker_guide');
  });

  it('keeps the notes that Claude reads', async () => {
    const response = await adminRequest('/claude/notes', {
      form: { content: 'Reply to Globex on Monday' },
    });

    expect(response.status).toBe(303);
    expect(await pageText('/claude')).toContain('Reply to Globex on Monday');
  });
});
