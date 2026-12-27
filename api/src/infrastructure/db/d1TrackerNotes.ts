import { desc } from 'drizzle-orm';
import type { ChangeAuthor } from '../../ports/applicationRepository';
import type { TrackerNote, TrackerNotes } from '../../ports/trackerNotes';
import type { Database } from './createDb';
import { trackerNotes } from './schema';

export class D1TrackerNotes implements TrackerNotes {
  constructor(private readonly db: Database) {}

  current(): Promise<TrackerNote | undefined> {
    return this.db
      .select({
        content: trackerNotes.content,
        createdAt: trackerNotes.createdAt,
        author: { email: trackerNotes.authorEmail, channel: trackerNotes.channel },
      })
      .from(trackerNotes)
      .orderBy(desc(trackerNotes.id))
      .limit(1)
      .get();
  }

  async replace(content: string, { email, channel }: ChangeAuthor): Promise<void> {
    await this.db.insert(trackerNotes).values({ content, authorEmail: email, channel });
  }
}
