import { Hono } from 'hono';
import type { z } from 'zod';
import { applicationRows } from '../../applications/applicationRow';
import type { UpdateOutcome } from '../../applications/applicationTracker';
import { summarize } from '../../applications/applicationSummary';
import { httpError } from '../../httpError';
import type { AdminEnv } from '../adminEnv';
import { describeProblems } from '../adminForms';
import { cellEdit, historyQuery, newApplicationForm, rowIdParam } from '../applicationForms';
import { ApplicationsPage } from '../pages/applications/ApplicationsPage';
import { ArchivedApplicationsPage } from '../pages/applications/ArchivedApplicationsPage';
import { HistoryPage } from '../pages/applications/HistoryPage';
import { SummaryPanel } from '../pages/applications/SummaryPanel';
import { trackerContext } from '../trackerContext';

const HISTORY_SIZE = 200;

const missingRow = () => httpError(404, 'NOT_FOUND', 'This application does not exist.');

const requireRowId = (raw: string): number => {
  const parsed = rowIdParam.safeParse(raw);
  if (!parsed.success) {
    throw missingRow();
  }
  return parsed.data;
};

const requireFound = ({ outcome }: UpdateOutcome): void => {
  if (outcome === 'not_found') {
    throw missingRow();
  }
};

const textFields = (form: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(form).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
  );

const problemText = (error: z.ZodError): string => describeProblems(error).join('; ');

export const applicationRoutes = new Hono<AdminEnv>()
  .get('/', async (c) => {
    const { tracker, today } = trackerContext(c, 'web');
    return c.html(<ApplicationsPage applications={await tracker.list()} today={today} />);
  })
  .post('/', async (c) => {
    const { tracker, today } = trackerContext(c, 'web');
    const values = textFields(await c.req.parseBody());
    const submitted = newApplicationForm.safeParse(values);
    if (!submitted.success) {
      const form = { values, problems: describeProblems(submitted.error) };
      const applications = await tracker.list();
      return c.html(
        <ApplicationsPage applications={applications} today={today} form={form} />,
        400
      );
    }
    const [{ outcome, application }] = await tracker.add([submitted.data]);
    if (outcome === 'duplicate') {
      const place = application.archivedAt ? 'in the archive' : 'in the table';
      const problem = `${application.company}, ${application.role} is already ${place}. Tick "Separate vacancy" to add it anyway.`;
      const applications = await tracker.list();
      return c.html(
        <ApplicationsPage
          applications={applications}
          today={today}
          form={{ values, problems: [problem] }}
        />,
        409
      );
    }
    return c.redirect('/applications', 303);
  })
  .get('/rows', async (c) => {
    const { tracker, today } = trackerContext(c, 'web');
    return c.json(applicationRows(await tracker.list(), today));
  })
  .get('/summary', async (c) => {
    const { tracker, today } = trackerContext(c, 'web');
    return c.html(<SummaryPanel summary={summarize(await tracker.list(), today)} />);
  })
  .get('/archive', async (c) => {
    const { tracker } = trackerContext(c, 'web');
    return c.html(<ArchivedApplicationsPage applications={await tracker.listArchived()} />);
  })
  .get('/history', async (c) => {
    const { tracker } = trackerContext(c, 'web');
    const { application } = historyQuery.parse(c.req.query());
    const changes = await tracker.changes({ applicationId: application, limit: HISTORY_SIZE });
    return c.html(<HistoryPage changes={changes} />);
  })
  .post('/changes/:id/undo', async (c) => {
    await trackerContext(c, 'web').tracker.undo(requireRowId(c.req.param('id')));
    return c.redirect('/applications/history', 303);
  })
  .patch('/:id', async (c) => {
    const { tracker, today } = trackerContext(c, 'web');
    const id = requireRowId(c.req.param('id'));
    const edit = cellEdit.safeParse(await c.req.json());
    if (!edit.success) {
      return c.text(problemText(edit.error), 400);
    }
    const [outcome] = await tracker.update([{ id, patch: edit.data }]);
    requireFound(outcome);
    const rows = applicationRows(await tracker.list(), today);
    return c.json(rows.find((row) => row.id === id) ?? null);
  })
  .put('/:id/archive', async (c) => {
    const id = requireRowId(c.req.param('id'));
    const [outcome] = await trackerContext(c, 'web').tracker.archive([id]);
    requireFound(outcome);
    return c.body(null, 204);
  })
  .delete('/:id/archive', async (c) => {
    const id = requireRowId(c.req.param('id'));
    const [outcome] = await trackerContext(c, 'web').tracker.restore([id]);
    requireFound(outcome);
    return c.body(null, 204);
  })
  .post('/:id/restore', async (c) => {
    const id = requireRowId(c.req.param('id'));
    const [outcome] = await trackerContext(c, 'web').tracker.restore([id]);
    requireFound(outcome);
    return c.redirect('/applications/archive', 303);
  });
