import { Hono, type Context } from 'hono';
import type { AdminEnv } from '../adminEnv';
import { describeProblems } from '../adminForms';
import { notesForm } from '../applicationForms';
import { ClaudePage } from '../pages/ClaudePage';
import { trackerContext } from '../trackerContext';

const connectorUrl = (c: Context<AdminEnv>): string => new URL('/mcp', c.req.url).href;

export const claudeRoutes = new Hono<AdminEnv>()
  .get('/', async (c) => {
    const note = await trackerContext(c, 'web').notes.current();
    const saved = c.req.query('saved') === '1';
    return c.html(<ClaudePage connectorUrl={connectorUrl(c)} note={note} saved={saved} />);
  })
  .post('/notes', async (c) => {
    const { notes, author } = trackerContext(c, 'web');
    const submitted = notesForm.safeParse(await c.req.parseBody());
    if (!submitted.success) {
      const problems = describeProblems(submitted.error);
      const note = await notes.current();
      return c.html(
        <ClaudePage connectorUrl={connectorUrl(c)} note={note} problems={problems} />,
        400
      );
    }
    await notes.replace(submitted.data.content, author);
    return c.redirect('/claude?saved=1', 303);
  });
