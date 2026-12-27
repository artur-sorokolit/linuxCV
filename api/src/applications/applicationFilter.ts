import type { ApplicationFields } from './application';
import type { ApplicationSource, ApplicationStatus } from './applicationOptions';
import { idleDays } from './idleDays';

export interface ApplicationFilter {
  search?: string;
  threadIds?: string[];
  statuses?: ApplicationStatus[];
  source?: ApplicationSource;
  minIdleDays?: number;
}

const mentions = ({ company, role, notes }: ApplicationFields, search: string): boolean =>
  [company, role, notes ?? ''].some((text) => text.toLowerCase().includes(search));

export const filterApplications = <Row extends ApplicationFields>(
  rows: Row[],
  { search = '', threadIds, statuses, source, minIdleDays }: ApplicationFilter,
  today: string
): Row[] => {
  const wanted = search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      mentions(row, wanted) &&
      (!threadIds || threadIds.some((id) => row.threadIds.includes(id))) &&
      (!statuses || statuses.includes(row.status)) &&
      (!source || row.source === source) &&
      (minIdleDays === undefined || (idleDays(row.lastActivityOn, today) ?? -1) >= minIdleDays)
  );
};
