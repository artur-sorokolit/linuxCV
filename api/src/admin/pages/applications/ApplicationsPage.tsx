import type { Application } from '../../../applications/application';
import { summarize } from '../../../applications/applicationSummary';
import { Layout } from '../Layout';
import { ApplicationsToolbar } from './ApplicationsToolbar';
import { NewApplicationForm, type NewApplicationFormProps } from './NewApplicationForm';
import { SummaryPanel } from './SummaryPanel';

interface ApplicationsPageProps {
  applications: Application[];
  today: string;
  form?: Omit<NewApplicationFormProps, 'today'>;
}

export const ApplicationsPage = ({ applications, today, form }: ApplicationsPageProps) => {
  const summary = summarize(applications, today);
  return (
    <Layout title="Applications" section="applications" wide bundle="applications">
      <div class="page-title">
        <h1>Applications</h1>
        <a href="/applications/history">History</a>
        <a href="/applications/archive">Archive</a>
      </div>
      <SummaryPanel summary={summary} />
      <NewApplicationForm today={today} {...form} />
      <ApplicationsToolbar byStatus={summary.byStatus} />
      <div id="applications-grid" />
      <p class="muted">
        Click a cell to edit it. Enter saves (Shift+Enter in long text), Esc cancels, Tab goes on.
      </p>
      <div id="toast" role="status" hidden />
    </Layout>
  );
};
