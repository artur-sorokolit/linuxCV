import type { ApplicationRow } from '../src/applications/applicationRow';

export interface RowFilter {
  search: string;
  statuses: string[];
  source: string;
  quietDays: number | null;
}

type FilteredFields = 'company' | 'role' | 'nextStep' | 'notes' | 'status' | 'source' | 'idleDays';

export type FilterableRow = Pick<ApplicationRow, FilteredFields>;

export const filterFromParams = (params: URLSearchParams): RowFilter => ({
  search: (params.get('search') ?? '').trim().toLowerCase(),
  statuses: params.getAll('status'),
  source: params.get('source') ?? '',
  quietDays: params.has('quiet') ? Number(params.get('quiet')) : null,
});

const mentions = ({ company, role, nextStep, notes }: FilterableRow, search: string): boolean =>
  [company, role, nextStep, notes].some((text) => (text ?? '').toLowerCase().includes(search));

export const matchesFilter = (row: FilterableRow, filter: RowFilter): boolean =>
  mentions(row, filter.search) &&
  (filter.statuses.length === 0 || filter.statuses.includes(row.status)) &&
  (filter.source === '' || filter.source === row.source) &&
  (filter.quietDays === null || (row.idleDays !== null && row.idleDays >= filter.quietDays));
