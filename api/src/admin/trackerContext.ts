import type { Context } from 'hono';
import { ApplicationTracker } from '../applications/applicationTracker';
import { todayAtHome } from '../applications/idleDays';
import { createDb } from '../infrastructure/db/createDb';
import { D1ApplicationRepository } from '../infrastructure/db/d1ApplicationRepository';
import { D1TrackerNotes } from '../infrastructure/db/d1TrackerNotes';
import type { ChangeChannel } from '../ports/applicationRepository';
import type { AdminEnv } from './adminEnv';

export const trackerContext = (c: Context<AdminEnv>, channel: ChangeChannel) => {
  const db = createDb(c.env);
  const author = { email: c.var.signedInEmail, channel };
  return {
    tracker: new ApplicationTracker(new D1ApplicationRepository(db), author),
    notes: new D1TrackerNotes(db),
    author,
    today: todayAtHome(),
  };
};
