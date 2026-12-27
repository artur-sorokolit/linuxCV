import type { Application } from '../../../applications/application';
import { formatTime } from '../formatTime';
import { Layout } from '../Layout';
import { StatusTag } from './StatusTag';

export const ArchivedApplicationsPage = ({ applications }: { applications: Application[] }) => (
  <Layout title="Archived applications" section="applications">
    <div class="page-title">
      <h1>Archived applications</h1>
      <a href="/applications">Back to the table</a>
    </div>
    {applications.length === 0 ? (
      <p class="muted">The archive is empty.</p>
    ) : (
      <table>
        <thead>
          <tr>
            <th>Company</th>
            <th>Role</th>
            <th>Status</th>
            <th>Archived</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {applications.map(({ id, company, role, status, archivedAt }) => (
            <tr>
              <td>{company}</td>
              <td>{role}</td>
              <td>
                <StatusTag status={status} />
              </td>
              <td class="muted">{archivedAt && formatTime(archivedAt)}</td>
              <td>
                <form method="post" action={`/applications/${id}/restore`}>
                  <button type="submit">Restore</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </Layout>
);
