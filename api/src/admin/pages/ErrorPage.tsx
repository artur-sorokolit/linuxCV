import { Layout } from './Layout';
import { PageHead } from './PageHead';

export const ErrorPage = ({ status, message }: { status: number; message: string }) => (
  <Layout title={String(status)}>
    <PageHead title={message} />
    <p class="muted">{`Error ${status}`}</p>
  </Layout>
);
