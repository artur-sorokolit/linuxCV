import { describe, expect, it } from 'vitest';
import type { ApplicationSource, ApplicationStatus } from './applicationOptions';
import { summarize, type SummaryInput } from './applicationSummary';

const TODAY = '2026-12-27';

const row = (
  status: ApplicationStatus,
  appliedOn: string | null = '2026-12-01',
  source: ApplicationSource | null = 'Company site'
): SummaryInput => ({ status, appliedOn, source });

describe('summarize', () => {
  it('keeps live conversations apart from replies of any kind', () => {
    const summary = summarize(
      [row('Applied'), row('No response'), row('Rejected'), row('Closed'), row('Interview')],
      TODAY
    );

    expect(summary).toMatchObject({
      tracked: 5,
      waiting: 1,
      live: 1,
      liveRate: 0.2,
      replyRate: 0.6,
    });
  });

  it('counts what was sent in the last seven days, today included', () => {
    const summary = summarize(
      [row('Applied', '2026-12-27'), row('Applied', '2026-12-21'), row('Applied', '2026-12-20')],
      TODAY
    );

    expect(summary.appliedLastWeek).toBe(2);
  });

  it('lists every status, even an empty one', () => {
    const { byStatus } = summarize([row('Applied')], TODAY);

    expect(byStatus.Applied).toBe(1);
    expect(byStatus.Offer).toBe(0);
  });

  it('compares the sources, the busiest first', () => {
    const { bySource } = summarize(
      [
        row('Rejected', null, 'Agency'),
        row('In contact', null, 'LinkedIn'),
        row('Applied', null, 'LinkedIn'),
        row('Applied', null, null),
      ],
      TODAY
    );

    expect(bySource).toEqual([
      { source: 'LinkedIn', total: 2, live: 1, replied: 1 },
      { source: 'Agency', total: 1, live: 0, replied: 1 },
      { source: 'Unknown', total: 1, live: 0, replied: 0 },
    ]);
  });

  it('groups by the month of applying, newest first, undated last', () => {
    const { byMonth } = summarize(
      [row('Applied', '2026-11-30'), row('Rejected', '2026-12-01'), row('Closed', null)],
      TODAY
    );

    expect(byMonth.map(({ month, total }) => [month, total])).toEqual([
      ['2026-12', 1],
      ['2026-11', 1],
      ['Undated', 1],
    ]);
  });

  it('has no rates before the first application', () => {
    expect(summarize([], TODAY)).toMatchObject({ tracked: 0, replyRate: 0, liveRate: 0 });
  });
});
