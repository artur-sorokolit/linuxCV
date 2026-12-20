import { CloudflareAccessKeys } from './access/cloudflareAccessKeys';
import { createAdminApp } from './adminApp';
import type { AdminBindings } from './adminEnv';

const ACCESS_KEYS_TTL_MS = 60 * 60 * 1000;

const app = createAdminApp({
  accessKeys: new CloudflareAccessKeys((input, init) => fetch(input, init), ACCESS_KEYS_TTL_MS),
});

export default { fetch: app.fetch } satisfies ExportedHandler<AdminBindings>;
