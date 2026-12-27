import { type Application } from './application';
import { type ApplicationSource, type ApplicationStatus } from './applicationOptions';
import { daysBetween } from './idleDays';

export type SummaryInput = Pick<Application, 'status' | 'appliedOn' | 'source'>;

export interface SourceSummary {
  source: ApplicationSource | 'Unknown';
  total: number;
  live: number;
  replied: number;
}

export interface MonthSummary {
  month: string;
  total: number;
  byStatus: Record<ApplicationStatus, number>;
}

export interface ApplicationSummary {
  tracked: number;
  waiting: number;
  live: number;
  liveRate: number;
  replyRate: number;
  appliedLastWeek: number;
  byStatus: Record<ApplicationStatus, number>;
  bySource: SourceSummary[];
  byMonth: MonthSummary[];
}

const WEEK_DAYS = 7;
export const UNDATED = 'Undated';

export const LIVE_STATUSES: readonly ApplicationStatus[] = ['In contact', 'Interview', 'Offer'];
const UNANSWERED_STATUSES: readonly ApplicationStatus[] = ['Applied', 'No response'];

const isLive = ({ status }: SummaryInput) => LIVE_STATUSES.includes(status);
const isReplied = ({ status }: SummaryInput) => !UNANSWERED_STATUSES.includes(status);

const count = (rows: SummaryInput[], matches: (row: SummaryInput) => boolean): number =>
  rows.filter(matches).length;

const share = (part: number, whole: number): number => (whole === 0 ? 0 : part / whole);

const countByStatus = (rows: SummaryInput[]): Record<ApplicationStatus, number> => {
  const tally = (wanted: ApplicationStatus) => count(rows, ({ status }) => status === wanted);
  return {
    Applied: tally('Applied'),
    'In contact': tally('In contact'),
    Interview: tally('Interview'),
    Offer: tally('Offer'),
    Rejected: tally('Rejected'),
    'No response': tally('No response'),
    Closed: tally('Closed'),
  };
};

const summarizeSources = (rows: SummaryInput[]): SourceSummary[] =>
  [...Map.groupBy(rows, ({ source }): SourceSummary['source'] => source ?? 'Unknown')]
    .map(([source, group]) => ({
      source,
      total: group.length,
      live: count(group, isLive),
      replied: count(group, isReplied),
    }))
    .sort((a, b) => b.total - a.total);

const summarizeMonths = (rows: SummaryInput[]): MonthSummary[] =>
  [...Map.groupBy(rows, ({ appliedOn }) => appliedOn?.slice(0, 7) ?? UNDATED)]
    .map(([month, group]) => ({
      month,
      total: group.length,
      byStatus: countByStatus(group),
    }))
    .sort((a, b) => {
      if (a.month === UNDATED || b.month === UNDATED) {
        return a.month === UNDATED ? 1 : -1;
      }
      return b.month.localeCompare(a.month);
    });

export const summarize = (rows: SummaryInput[], today: string): ApplicationSummary => {
  const live = count(rows, isLive);
  return {
    tracked: rows.length,
    waiting: count(rows, ({ status }) => status === 'Applied'),
    live,
    liveRate: share(live, rows.length),
    replyRate: share(count(rows, isReplied), rows.length),
    appliedLastWeek: count(
      rows,
      ({ appliedOn }) => appliedOn !== null && daysBetween(appliedOn, today) < WEEK_DAYS
    ),
    byStatus: countByStatus(rows),
    bySource: summarizeSources(rows),
    byMonth: summarizeMonths(rows),
  };
};
