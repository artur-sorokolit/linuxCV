import { eq } from 'drizzle-orm';
import type { AnswerEntry, AnswerStore, StoredAnswer } from '../../ports/answerStore';
import type { Database } from './createDb';
import { answerCache } from './schema';
import { isoNow } from './sqlTime';
import { incoming } from './sqlUpsert';

export class D1AnswerStore implements AnswerStore {
  constructor(private readonly db: Database) {}

  async find(key: string): Promise<StoredAnswer | undefined> {
    return this.db
      .select({ answer: answerCache.answer, modelUsed: answerCache.modelUsed })
      .from(answerCache)
      .where(eq(answerCache.key, key))
      .get();
  }

  async save(entry: AnswerEntry): Promise<void> {
    await this.db
      .insert(answerCache)
      .values(entry)
      .onConflictDoUpdate({
        target: answerCache.key,
        set: {
          question: incoming(answerCache.question),
          answer: incoming(answerCache.answer),
          modelUsed: incoming(answerCache.modelUsed),
          createdAt: isoNow,
        },
      });
  }
}
