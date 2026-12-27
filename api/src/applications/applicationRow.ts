import type { Application, ApplicationFields } from './application';
import { STALE_AFTER_DAYS } from './applicationOptions';
import { idleDays } from './idleDays';
import { repeatedVacancyIds } from './sameVacancy';

export interface ApplicationRow extends Omit<ApplicationFields, 'threadIds'> {
  id: number;
  threadIds: string;
  idleDays: number | null;
  quiet: boolean;
  repeated: boolean;
}

export const applicationRows = (applications: Application[], today: string): ApplicationRow[] => {
  const repeatedIds = repeatedVacancyIds(applications);
  return applications.map(
    ({ createdAt: _createdAt, updatedAt: _updatedAt, archivedAt: _archivedAt, ...fields }) => {
      const idle = idleDays(fields.lastActivityOn, today);
      return {
        ...fields,
        threadIds: fields.threadIds.join(', '),
        idleDays: idle,
        quiet: fields.status === 'Applied' && idle !== null && idle >= STALE_AFTER_DAYS,
        repeated: repeatedIds.has(fields.id),
      };
    }
  );
};
