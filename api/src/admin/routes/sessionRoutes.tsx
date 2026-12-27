import { Hono } from 'hono';
import { httpError } from '../../httpError';
import { createDb } from '../../infrastructure/db/createDb';
import { D1ConversationLog } from '../../infrastructure/db/d1ConversationLog';
import { reviewForm, sessionIdParam, sessionListQuery } from '../adminForms';
import type { AdminBindings, AdminEnv } from '../adminEnv';
import { SessionPage } from '../pages/SessionPage';
import { SessionsPage } from '../pages/SessionsPage';

const conversationLog = (env: AdminBindings) => new D1ConversationLog(createDb(env));

const missingConversation = () => httpError(404, 'NOT_FOUND', 'This conversation does not exist.');

const requireSessionId = (raw: string): string => {
  const parsed = sessionIdParam.safeParse(raw);
  if (!parsed.success) {
    throw missingConversation();
  }
  return parsed.data;
};

export const sessionRoutes = new Hono<AdminEnv>()
  .get('/', async (c) => {
    const { page, ...filter } = sessionListQuery.parse({
      ...c.req.query(),
      answers: c.req.queries('answers'),
    });
    const result = await conversationLog(c.env).list(filter, page);
    const query = new URL(c.req.url).searchParams;
    return c.html(<SessionsPage filter={filter} query={query} page={page} result={result} />);
  })
  .get('/:id', async (c) => {
    const conversation = await conversationLog(c.env).find(requireSessionId(c.req.param('id')));
    if (!conversation) {
      throw missingConversation();
    }
    return c.html(<SessionPage conversation={conversation} />);
  })
  .post('/:id/review', async (c) => {
    const id = requireSessionId(c.req.param('id'));
    const review = reviewForm.safeParse(await c.req.parseBody());
    if (!review.success) {
      throw httpError(400, 'BAD_REQUEST', 'The note is too long.');
    }
    if (!(await conversationLog(c.env).review(id, review.data))) {
      throw missingConversation();
    }
    return c.redirect(`/sessions/${id}`, 303);
  });
