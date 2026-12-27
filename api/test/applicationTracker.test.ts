import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { applicationDraftSchema, type ApplicationFields } from '../src/applications/application';
import { ApplicationTracker } from '../src/applications/applicationTracker';
import { createDb } from '../src/infrastructure/db/createDb';
import { D1ApplicationRepository } from '../src/infrastructure/db/d1ApplicationRepository';

const THREAD = '19a1b2c3d4e5f607';
const OTHER_THREAD = '19a1b2c3d4e5f608';
const OWNER = { email: 'owner@example.com', channel: 'web' } as const;
const CLAUDE = { email: 'guest@example.com', channel: 'claude' } as const;

const draft = (fields: Partial<ApplicationFields> = {}): ApplicationFields =>
  applicationDraftSchema.parse({ company: 'Acme', role: 'Engineer', ...fields });

describe('ApplicationTracker', () => {
  let tracker: ApplicationTracker;
  let claude: ApplicationTracker;

  const addOne = async (fields: Partial<ApplicationFields> = {}) => {
    const [{ application }] = await tracker.add([{ draft: draft(fields) }]);
    return application;
  };

  beforeEach(async () => {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM application_changes'),
      env.DB.prepare('DELETE FROM applications'),
    ]);
    const repository = new D1ApplicationRepository(createDb(env));
    tracker = new ApplicationTracker(repository, OWNER);
    claude = new ApplicationTracker(repository, CLAUDE);
  });

  describe('listing', () => {
    it('puts the newest activity on top and undated rows last', async () => {
      await addOne({ company: 'Old', lastActivityOn: '2026-10-01' });
      await addOne({ company: 'Undated' });
      await addOne({ company: 'New', lastActivityOn: '2026-12-01' });

      const companies = (await tracker.list()).map(({ company }) => company);

      expect(companies).toEqual(['New', 'Old', 'Undated']);
    });
  });

  describe('adding', () => {
    it('stores every field of a new application', async () => {
      const fields = draft({
        status: 'In contact',
        appliedOn: '2026-12-01',
        lastActivityOn: '2026-12-02',
        nextStep: 'Reply',
        source: 'LinkedIn',
        gmailUrl: 'https://mail.google.com/mail/#all/19a1b2c3d4e5f607',
        notes: 'Remote',
        threadIds: [THREAD],
      });

      const [added] = await tracker.add([{ draft: fields }]);

      expect(added.outcome).toBe('added');
      expect(await tracker.list()).toEqual([added.application]);
      expect(added.application).toMatchObject(fields);
    });

    it('adds several at once, each with its own history', async () => {
      const outcomes = await tracker.add([
        { draft: draft({ company: 'One' }) },
        { draft: draft({ company: 'Two' }) },
      ]);

      for (const { application } of outcomes) {
        const [change] = await tracker.changes({ applicationId: application.id, limit: 5 });
        expect(change).toMatchObject({ company: application.company, before: null });
      }
    });

    it.each([
      ['the same email thread', { company: 'Other name', threadIds: [THREAD] }],
      ['the same company and role in another spelling', { company: ' ACME ', role: 'engineer' }],
    ])('does not add a second row for %s', async (_case, fields) => {
      const existing = await addOne({ threadIds: [THREAD] });

      const [outcome] = await claude.add([{ draft: draft(fields) }]);

      expect(outcome).toEqual({ outcome: 'duplicate', application: existing });
      expect(await tracker.list()).toHaveLength(1);
    });

    it('does not bring back an application that was archived', async () => {
      const { id } = await addOne({ threadIds: [THREAD] });
      await tracker.archive([id]);

      const [outcome] = await claude.add([{ draft: draft({ threadIds: [THREAD] }) }]);

      expect(outcome.outcome).toBe('duplicate');
      expect(await tracker.list()).toEqual([]);
    });

    it('notices a repeat inside one request', async () => {
      const outcomes = await claude.add([{ draft: draft() }, { draft: draft() }]);

      expect(outcomes.map(({ outcome }) => outcome)).toEqual(['added', 'duplicate']);
      expect(outcomes[1].application).toEqual(outcomes[0].application);
    });

    it('adds a repeat when it is meant to be separate', async () => {
      await addOne();

      const [outcome] = await claude.add([{ draft: draft(), allowDuplicate: true }]);

      expect(outcome.outcome).toBe('added');
      expect(await tracker.list()).toHaveLength(2);
    });
  });

  describe('updating', () => {
    it('changes only the given fields and remembers who did it', async () => {
      const { id } = await addOne({ notes: 'Keep me', status: 'Applied' });

      const [outcome] = await claude.update([{ id, patch: { status: 'Rejected' } }]);

      expect(outcome).toMatchObject({
        outcome: 'updated',
        application: { id, status: 'Rejected', notes: 'Keep me' },
      });
      const [change] = await tracker.changes({ applicationId: id, limit: 1 });
      expect(change).toMatchObject({
        author: CLAUDE,
        before: { status: 'Applied' },
        after: { status: 'Rejected' },
      });
    });

    it('links another email thread without losing the known ones', async () => {
      const { id } = await addOne({ threadIds: [THREAD] });

      await claude.update([{ id, patch: {}, addThreadIds: [THREAD, OTHER_THREAD] }]);

      expect((await tracker.list())[0].threadIds).toEqual([THREAD, OTHER_THREAD]);
    });

    it('leaves no history when nothing really changes', async () => {
      const { id } = await addOne({ notes: 'Same', threadIds: [THREAD] });

      const [outcome] = await tracker.update([
        { id, patch: { notes: 'Same', threadIds: [THREAD] } },
      ]);

      expect(outcome.outcome).toBe('unchanged');
      expect(await tracker.changes({ applicationId: id, limit: 5 })).toHaveLength(1);
    });

    it('reports an unknown row and still updates the others', async () => {
      const { id } = await addOne();

      const outcomes = await claude.update([
        { id: 999_999, patch: { status: 'Offer' } },
        { id, patch: { status: 'Offer' } },
      ]);

      expect(outcomes[0]).toEqual({ outcome: 'not_found', id: 999_999 });
      expect(outcomes[1]).toMatchObject({ outcome: 'updated', application: { status: 'Offer' } });
    });

    it('applies two edits of the same row one after another', async () => {
      const { id } = await addOne();

      await claude.update([
        { id, patch: { status: 'Interview' } },
        { id, patch: { status: 'Offer', notes: 'Signed' } },
      ]);

      expect((await tracker.list())[0]).toMatchObject({ status: 'Offer', notes: 'Signed' });
    });
  });

  describe('archiving', () => {
    it('hides the row from the table and brings it back unchanged', async () => {
      const application = await addOne();

      await tracker.archive([application.id]);
      expect(await tracker.list()).toEqual([]);
      expect((await tracker.listArchived()).map(({ id }) => id)).toEqual([application.id]);

      await tracker.restore([application.id]);
      expect(await tracker.list()).toEqual([
        { ...application, updatedAt: expect.stringMatching(/Z$/) },
      ]);
    });
  });

  describe('undoing', () => {
    const latestChange = async () => (await tracker.changes({ limit: 1 }))[0];

    it('returns the previous values', async () => {
      const { id } = await addOne({ status: 'Applied', nextStep: 'Wait' });
      await claude.update([{ id, patch: { status: 'Rejected', nextStep: null } }]);

      await tracker.undo((await latestChange()).id);

      expect((await tracker.list())[0]).toMatchObject({ status: 'Applied', nextStep: 'Wait' });
    });

    it('can itself be undone', async () => {
      const { id } = await addOne({ status: 'Applied' });
      await claude.update([{ id, patch: { status: 'Rejected' } }]);
      await tracker.undo((await latestChange()).id);

      await tracker.undo((await latestChange()).id);

      expect((await tracker.list())[0].status).toBe('Rejected');
    });

    it('archives a row when its creation is undone', async () => {
      await addOne();

      await tracker.undo((await latestChange()).id);

      expect(await tracker.list()).toEqual([]);
      expect(await tracker.listArchived()).toHaveLength(1);
    });

    it('refuses to overwrite a newer edit of the same field', async () => {
      const { id } = await addOne({ status: 'Applied' });
      await claude.update([{ id, patch: { status: 'Rejected' } }]);
      const older = await latestChange();
      await tracker.update([{ id, patch: { status: 'Offer' } }]);

      await expect(tracker.undo(older.id)).rejects.toMatchObject({ status: 409 });
      expect((await tracker.list())[0].status).toBe('Offer');
    });

    it('fails for a change that does not exist', async () => {
      await expect(tracker.undo(999_999)).rejects.toMatchObject({ status: 404 });
    });
  });
});
