import type { Application } from '../../../applications/application';
import { formatTime } from '../../formatDate';
import { Layout } from '../Layout';
import { BackToTable } from './BackToTable';
import { StatusTag } from './StatusTag';

export const ArchivedApplicationsPage = ({ applications }: { applications: Application[] }) => (
  <Layout title="Archived applications" section="applications">
    <BackToTable title="Archived applications" />
    {applications.length === 0 ? (
      <p class="card empty">The archive is empty.</p>
    ) : (
      <div class="card table-card">
        <table class="stacking">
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
                <td class="lead">{company}</td>
                <td>{role}</td>
                <td>
                  <StatusTag status={status} />
                </td>
                <td class="date" data-label="Archived">
                  {archivedAt && formatTime(archivedAt)}
                </td>
                <td class="row-action">
                  <form method="post" action={`/applications/${id}/restore`}>
                    <button type="submit" class="button small">
                      Restore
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
