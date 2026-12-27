import type { PropsWithChildren } from 'hono/jsx';

export const PageHead = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <div class="page-head">
    <h1>{title}</h1>
    {children && <div class="page-actions">{children}</div>}
  </div>
);
