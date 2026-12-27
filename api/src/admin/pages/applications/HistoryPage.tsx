import type { ApplicationChange } from '../../../ports/applicationRepository';
import { formatTime } from '../../formatDate';
import { Layout } from '../Layout';
import { BackToTable } from './BackToTable';
import { ChangeDetails } from './ChangeDetails';

const CHANNEL_LABELS: Record<ApplicationChange['author']['channel'], string> = {
  web: 'in the table',
  claude: 'through Claude',
};

export const HistoryPage = ({ changes }: { changes: ApplicationChange[] }) => (
  <Layout title="History of changes" section="applications">
    <BackToTable title="History of changes" />
    {changes.length === 0 ? (
      <p class="card empty">Nothing has changed yet.</p>
    ) : (
      <div class="card table-card">
        <table class="stacking">
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>Application</th>
              <th>What</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {changes.map((change) => (
              <tr>
                <td class="date">{formatTime(change.createdAt)}</td>
                <td>
                  {change.author.email}
                  <div class="muted">{CHANNEL_LABELS[change.author.channel]}</div>
                </td>
                <td>
                  <a
                    class="lead"
                    href={`/applications/history?application=${change.applicationId}`}
                  >
                    {change.company}
                  </a>
                  <div class="muted">{change.role}</div>
                </td>
                <td class="message wrap">
                  <ChangeDetails change={change} />
                </td>
                <td class="row-action">
                  <form method="post" action={`/applications/changes/${change.id}/undo`}>
                    <button type="submit" class="button small">
                      Undo
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </Layout>
);
