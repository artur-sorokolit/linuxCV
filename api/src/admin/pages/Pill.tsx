import type { PropsWithChildren } from 'hono/jsx';

export type PillTone = 'good' | 'warning' | 'bad';

export const Pill = ({ tone, children }: PropsWithChildren<{ tone: PillTone }>) => (
  <span class={`pill tone-${tone}`}>{children}</span>
);
