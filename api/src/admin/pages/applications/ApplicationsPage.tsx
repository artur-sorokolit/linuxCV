import type { ApplicationSummary } from '../../../applications/applicationSummary';
import { Layout } from '../Layout';
import { PageHead } from '../PageHead';
import { ApplicationsToolbar } from './ApplicationsToolbar';

export const ApplicationsPage = ({ byStatus }: Pick<ApplicationSummary, 'byStatus'>) => (
  <Layout title="Applications" section="applications" bundle="applications" fullSize>
    <PageHead title="Applications">
      <a class="button quiet" href="/applications/statistics">
        Statistics
      </a>
      <a class="button quiet" href="/applications/history">
        History
      </a>
      <a class="button quiet" href="/applications/archive">
        Archive
      </a>
      <a class="button primary" href="/applications/new">
        Add application
      </a>
    </PageHead>
    <ApplicationsToolbar byStatus={byStatus} />
    <div id="applications-grid" class="card" />
    <p class="grid-help">
      Click a cell to edit it. Enter saves (Shift+Enter in long text), Esc cancels, Tab goes on.
    </p>
    <div id="toast" role="status" hidden />
  </Layout>
);
