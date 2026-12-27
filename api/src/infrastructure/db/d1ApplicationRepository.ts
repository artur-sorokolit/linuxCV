import { desc, eq, getTableColumns, sql, type SQL } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import type { Application, ApplicationFields } from '../../applications/application';
import type {
  ApplicationChange,
  ApplicationEdit,
  ApplicationRepository,
  ChangeAuthor,
  ChangeFilter,
} from '../../ports/applicationRepository';
import type { Database } from './createDb';
import { applicationChanges, applications } from './schema';
import { isoNow } from './sqlTime';

const lastInsertedId = sql`last_insert_rowid()`;

const isRowList = (result: unknown): result is Application[] => Array.isArray(result);

const changeColumns = {
  id: applicationChanges.id,
  applicationId: applicationChanges.applicationId,
  company: applications.company,
  role: applications.role,
  createdAt: applicationChanges.createdAt,
  author: { email: applicationChanges.authorEmail, channel: applicationChanges.channel },
  before: applicationChanges.before,
  after: applicationChanges.after,
};

export class D1ApplicationRepository implements ApplicationRepository {
  constructor(private readonly db: Database) {}

  list(): Promise<Application[]> {
    return this.db.select(getTableColumns(applications)).from(applications);
  }

  create(drafts: ApplicationFields[], author: ChangeAuthor): Promise<Application[]> {
    return this.saveWithHistory(
      drafts.flatMap((draft) => [
        this.db.insert(applications).values(draft).returning(),
        this.historyOf(lastInsertedId, author, { before: null, after: draft }),
      ])
    );
  }

  update(edits: ApplicationEdit[], author: ChangeAuthor): Promise<Application[]> {
    return this.saveWithHistory(
      edits.flatMap(({ id, before, after }) => [
        this.db
          .update(applications)
          .set({ ...after, updatedAt: isoNow })
          .where(eq(applications.id, id))
          .returning(),
        this.historyOf(id, author, { before, after }),
      ])
    );
  }

  changes({ applicationId, limit }: ChangeFilter): Promise<ApplicationChange[]> {
    return this.selectChanges()
      .where(applicationId ? eq(applicationChanges.applicationId, applicationId) : undefined)
      .orderBy(desc(applicationChanges.id))
      .limit(limit);
  }

  findChange(id: number): Promise<ApplicationChange | undefined> {
    return this.selectChanges().where(eq(applicationChanges.id, id)).get();
  }

  private historyOf(
    applicationId: number | SQL,
    { email, channel }: ChangeAuthor,
    change: Pick<ApplicationChange, 'before' | 'after'>
  ) {
    return this.db
      .insert(applicationChanges)
      .values({ applicationId, authorEmail: email, channel, ...change });
  }

  private selectChanges() {
    return this.db
      .select(changeColumns)
      .from(applicationChanges)
      .innerJoin(applications, eq(applications.id, applicationChanges.applicationId));
  }

  private async saveWithHistory(writes: BatchItem<'sqlite'>[]): Promise<Application[]> {
    const [first, ...rest] = writes;
    if (!first) {
      return [];
    }
    const results: unknown[] = await this.db.batch([first, ...rest]);
    return results.filter(isRowList).flat();
  }
}
