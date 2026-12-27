import { httpError } from '../httpError';
import type {
  ApplicationChange,
  ApplicationEdit,
  ApplicationRepository,
  ChangeAuthor,
  ChangeFilter,
  TrackedPatch,
} from '../ports/applicationRepository';
import type { Application, ApplicationFields, ApplicationPatch } from './application';
import { changedFields, matchesState } from './changedFields';
import { isSameApplication } from './sameVacancy';

export interface NewApplication {
  draft: ApplicationFields;
  allowDuplicate?: boolean;
}

export interface ApplicationUpdate {
  id: number;
  patch: ApplicationPatch;
  addThreadIds?: string[];
}

export interface AddOutcome {
  outcome: 'added' | 'duplicate';
  application: Application;
}

export type UpdateOutcome =
  | { outcome: 'updated' | 'unchanged'; application: Application }
  | { outcome: 'not_found'; id: number };

interface PatchById {
  id: number;
  patchFor: (current: Application) => TrackedPatch;
}

const byNewestActivity = (a: Application, b: Application): number =>
  (b.lastActivityOn ?? '').localeCompare(a.lastActivityOn ?? '') || b.id - a.id;

export class ApplicationTracker {
  constructor(
    private readonly repository: ApplicationRepository,
    private readonly author: ChangeAuthor,
    private readonly now: () => Date = () => new Date()
  ) {}

  async list(): Promise<Application[]> {
    return this.sorted(({ archivedAt }) => archivedAt === null);
  }

  async listArchived(): Promise<Application[]> {
    return this.sorted(({ archivedAt }) => archivedAt !== null);
  }

  changes(filter: ChangeFilter): Promise<ApplicationChange[]> {
    return this.repository.changes(filter);
  }

  async add(requests: NewApplication[]): Promise<AddOutcome[]> {
    const existing = await this.repository.list();
    const accepted: ApplicationFields[] = [];
    const plan = requests.map(({ draft, allowDuplicate = false }) => {
      const known = allowDuplicate
        ? undefined
        : existing.find((application) => isSameApplication(application, draft));
      if (known) {
        return () => ({ outcome: 'duplicate' as const, application: known });
      }
      const repeated = allowDuplicate
        ? -1
        : accepted.findIndex((earlier) => isSameApplication(earlier, draft));
      if (repeated >= 0) {
        return (created: Application[]) => ({
          outcome: 'duplicate' as const,
          application: created[repeated],
        });
      }
      const position = accepted.push(draft) - 1;
      return (created: Application[]) => ({
        outcome: 'added' as const,
        application: created[position],
      });
    });
    const created = await this.repository.create(accepted, this.author);
    return plan.map((outcomeFrom) => outcomeFrom(created));
  }

  update(updates: ApplicationUpdate[]): Promise<UpdateOutcome[]> {
    return this.apply(
      updates.map(({ id, patch, addThreadIds = [] }) => ({
        id,
        patchFor: (current) => {
          const threadIds = patch.threadIds ?? current.threadIds;
          return { ...patch, threadIds: [...new Set([...threadIds, ...addThreadIds])] };
        },
      }))
    );
  }

  archive(ids: number[]): Promise<UpdateOutcome[]> {
    const archivedAt = this.now().toISOString();
    return this.apply(
      ids.map((id) => ({
        id,
        patchFor: (current) => ({ archivedAt: current.archivedAt ?? archivedAt }),
      }))
    );
  }

  restore(ids: number[]): Promise<UpdateOutcome[]> {
    return this.apply(ids.map((id) => ({ id, patchFor: () => ({ archivedAt: null }) })));
  }

  async undo(changeId: number): Promise<UpdateOutcome> {
    const change = await this.repository.findChange(changeId);
    if (!change) {
      throw httpError(404, 'NOT_FOUND', 'This change does not exist.');
    }
    const { applicationId, before, after } = change;
    if (before === null) {
      const [archived] = await this.archive([applicationId]);
      return archived;
    }
    const [undone] = await this.apply([
      {
        id: applicationId,
        patchFor: (current) => {
          if (!matchesState(current, after)) {
            throw httpError(
              409,
              'CHANGED_SINCE',
              'These fields were edited again later. Undo the newer change first.'
            );
          }
          return before;
        },
      },
    ]);
    return undone;
  }

  private async sorted(visible: (application: Application) => boolean): Promise<Application[]> {
    return (await this.repository.list()).filter(visible).sort(byNewestActivity);
  }

  private async apply(patches: PatchById[]): Promise<UpdateOutcome[]> {
    const current = new Map((await this.repository.list()).map((row) => [row.id, row]));
    const edits: ApplicationEdit[] = [];
    const outcomes = patches.map(({ id, patchFor }): UpdateOutcome['outcome'] => {
      const application = current.get(id);
      if (!application) {
        return 'not_found';
      }
      const change = changedFields(application, patchFor(application));
      if (!change) {
        return 'unchanged';
      }
      edits.push({ id, ...change });
      current.set(id, { ...application, ...change.after });
      return 'updated';
    });
    const saved = await this.repository.update(edits, this.author);
    saved.forEach((application) => current.set(application.id, application));
    return patches.map(({ id }, index) => {
      const application = current.get(id);
      const outcome = outcomes[index];
      return application && outcome !== 'not_found'
        ? { outcome, application }
        : { outcome: 'not_found', id };
    });
  }
}
