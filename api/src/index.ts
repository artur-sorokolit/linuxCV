import { env } from 'cloudflare:workers';
import { createApp } from './app';
import type { WorkerEnv } from './appEnv';
import { createDependencies } from './composition/dependencies';
import { housekeeping } from './housekeeping';

const app = createApp(createDependencies(env));

export default {
  fetch: app.fetch,
  scheduled: (_controller, env, ctx) => {
    ctx.waitUntil(housekeeping(env));
  },
} satisfies ExportedHandler<WorkerEnv>;
