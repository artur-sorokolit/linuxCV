# linuxCV

A portfolio that looks like a Linux desktop in the browser: draggable windows, a dock, an AI terminal that answers questions about Artur, and a contact form.

Live: [artur-sorokolit.uk](https://artur-sorokolit.uk)

## Stack

- `client/` - React 19, TypeScript, Vite. Served by Cloudflare Pages.
- `api/` - Hono on Cloudflare Workers, D1 with Drizzle, free OpenRouter models. Served on `api.artur-sorokolit.uk`.
- `api/src/admin/` - the admin panel (job applications, chat sessions, contact emails, settings), a second Worker (`wrangler.admin.jsonc`) on `admin.artur-sorokolit.uk` behind Cloudflare Access. It shares the D1 database and checks the Access token on every request. Guests are listed in the `ADMIN_GUEST_EMAILS` secret, comma separated, and in the Access policy.
- Admin staging - pushing the `staging` branch deploys the admin panel to `admin-staging.artur-sorokolit.uk` with its own D1 database, so edits there never reach the real table. The site staging, its Pages previews and the admin staging share one Cloudflare Access app, open to the owner and guests only.
- `api/src/admin/mcp/` - the connector that lets Claude read and edit the job applications. It lives at `/mcp` on the admin domain and uses the same Access sign-in.
- `api/admin-client/` - browser code of the admin panel, bundled into `api/src/generated/` by `npm run content`. Styles live in `api/admin-client/styles/`, and the design decisions behind them in `.interface-design/system.md`. The data grid is behind `dataGrid/`: only `tabulatorGrid.ts` knows about Tabulator.
- `contract/` - HTTP contract tests that run against any API URL.
- `shared/` - CV content used by both the site and the assistant.

## Run locally

Needs Node.js 20 or newer.

```bash
make install
make dev        # site on localhost:5173, API on localhost:5000
```

Local config, never committed:

- `client/.env` - copy `client/.env.example`.
- `api/.dev.vars` - `IP_HASH_SALT` (16+ characters), `OPENROUTER_API_KEY`, and `CORS_ORIGINS` with `http://localhost:5173` added.

Other commands: `make test`, `make lint`, `make format`, `make contract`. Run `make help` for the full list.

## Deploy

- **Site:** Cloudflare Pages builds `main` on every push.
- **API:** the `API` GitHub workflow checks every change to `api/` or `shared/`, and on `main` applies D1 migrations and deploys both Workers. It needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets. `make deploy-api` does the same by hand. Pages and the Worker deploy in parallel, so API changes must keep working with the live site.
- **Secrets:** set with `npx wrangler secret put <NAME>` from `api/`.

## More

- `docs/api-on-workers.md` - architecture, decisions and the migration from Render and Neon.
- Database schema and review views: `api/src/infrastructure/db/schema.ts` and `api/migrations/`.

## License

ISC
