import { APPLICATION_STATUSES } from '../../../applications/applicationOptions';
import type { ApplicationSummary } from '../../../applications/applicationSummary';
import { StatusTag } from './StatusTag';

const percent = (share: number): string => `${Math.round(share * 100)}%`;

export const SummaryPanel = ({ summary }: { summary: ApplicationSummary }) => {
  const tiles = [
    { label: 'Tracked', value: summary.tracked },
    { label: 'Sent in the last 7 days', value: summary.appliedLastWeek },
    { label: 'Waiting for an answer', value: summary.waiting },
    {
      label: 'Live conversations',
      value: summary.live,
      hint: `${percent(summary.liveRate)} of all`,
    },
    {
      label: 'Got any reply',
      value: percent(summary.replyRate),
      hint: 'rejections and closed included',
    },
  ];
  return (
    <section id="summary">
      <dl class="tiles">
        {tiles.map(({ label, value, hint }) => (
          <div>
            <dt>{label}</dt>
            <dd>
              {value}
              {hint && <small>{hint}</small>}
            </dd>
          </div>
        ))}
      </dl>
      <details class="breakdown">
        <summary>By source and month</summary>
        <div class="breakdown-tables">
          <table>
            <thead>
              <tr>
                <th>Source</th>
                <th class="number">Sent</th>
                <th class="number">Any reply</th>
                <th class="number">Live now</th>
              </tr>
            </thead>
            <tbody>
              {summary.bySource.map(({ source, total, replied, live }) => (
                <tr>
                  <td>{source}</td>
                  <td class="number">{total}</td>
                  <td class="number">{percent(replied / total)}</td>
                  <td class="number">{live}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table>
            <thead>
              <tr>
                <th>Month</th>
                <th class="number">Sent</th>
                {APPLICATION_STATUSES.map((status) => (
                  <th class="number">
                    <StatusTag status={status} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {summary.byMonth.map(({ month, total, byStatus }) => (
                <tr>
                  <td>{month}</td>
                  <td class="number">{total}</td>
                  {APPLICATION_STATUSES.map((status) => (
                    <td class="number">{byStatus[status]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
};
