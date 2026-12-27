import { PageHead } from '../PageHead';

export const BackToTable = ({ title }: { title: string }) => (
  <PageHead title={title}>
    <a class="button quiet" href="/applications">
      Back to the table
    </a>
  </PageHead>
);
