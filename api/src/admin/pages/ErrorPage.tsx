import { Layout } from './Layout';

export const ErrorPage = ({ status, message }: { status: number; message: string }) => (
  <Layout title={String(status)}>
    <h1>{status}</h1>
    <p>{message}</p>
  </Layout>
);
