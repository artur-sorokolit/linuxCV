# linuxCV

A portfolio that looks like a Linux desktop in the browser: draggable windows, a taskbar, an AI assistant that answers questions about Artur, and a contact form.

Live: [artur-sorokolit.uk](https://artur-sorokolit.uk)

## Stack

- `client/` - React 19, TypeScript, Vite. Served by Cloudflare Pages.
- `api/` - Hono on Cloudflare Workers, D1 with Drizzle, free OpenRouter models. Served on `api.artur-sorokolit.uk`.
- `api/src/admin/` - the owner's admin panel (chat sessions, contact emails, settings), a second Worker (`wrangler.admin.jsonc`) on `admin.artur-sorokolit.uk` behind Cloudflare Access. It shares the D1 database and checks the Access token on every request.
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
