import { env } from 'cloudflare:workers';
import { createApp } from './app';
import type { WorkerEnv } from './appEnv';
import { createDependencies } from './composition/dependencies';
import { housekeeping } from './housekeeping';

const dependencies = createDependencies(env);
const app = createApp(dependencies);

export default {
  fetch: app.fetch,
  scheduled: (_controller, env, ctx) => {
    ctx.waitUntil(housekeeping(env, dependencies.llm.provider, dependencies.settings));
  },
} satisfies ExportedHandler<WorkerEnv>;
