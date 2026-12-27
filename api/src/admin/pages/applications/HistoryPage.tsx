import type { ApplicationChange } from '../../../ports/applicationRepository';
import { formatTime } from '../formatTime';
import { Layout } from '../Layout';
import { ChangeDetails } from './ChangeDetails';

const CHANNEL_LABELS: Record<ApplicationChange['author']['channel'], string> = {
  web: 'in the table',
  claude: 'through Claude',
};

export const HistoryPage = ({ changes }: { changes: ApplicationChange[] }) => (
  <Layout title="History of changes" section="applications">
    <div class="page-title">
      <h1>History of changes</h1>
      <a href="/applications">Back to the table</a>
    </div>
    {changes.length === 0 ? (
      <p class="muted">Nothing has changed yet.</p>
    ) : (
      <table>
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
              <td class="muted">{formatTime(change.createdAt)}</td>
              <td>
                {change.author.email}
                <div class="muted">{CHANNEL_LABELS[change.author.channel]}</div>
              </td>
              <td>
                <a href={`/applications/history?application=${change.applicationId}`}>
                  {change.company}
                </a>
                <div class="muted">{change.role}</div>
              </td>
              <td class="message">
                <ChangeDetails change={change} />
              </td>
              <td>
                <form method="post" action={`/applications/changes/${change.id}/undo`}>
                  <button type="submit">Undo</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </Layout>
);
