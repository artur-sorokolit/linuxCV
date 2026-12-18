import { createApp } from './app';
import type { WorkerEnv } from './appEnv';
import { housekeeping } from './housekeeping';

const app = createApp();

export default {
  fetch: app.fetch,
  scheduled: (_controller, env, ctx) => {
    ctx.waitUntil(housekeeping(env));
  },
} satisfies ExportedHandler<WorkerEnv>;
