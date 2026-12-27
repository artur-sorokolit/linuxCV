# linuxCV

My portfolio: a landing page and a Linux desktop in the browser, with draggable windows, a dock and an AI terminal that answers questions about my work.

**Live: [artur-sorokolit.uk](https://artur-sorokolit.uk)**

| Landing | Desktop |
|---|---|
| ![Landing page](docs/images/landing.webp) | ![Desktop with the projects window](docs/images/desktop.webp) |

## What is inside

- **Desktop in the browser:** windows, dock, languages, and an address for every window.
- **AI terminal:** streams answers from free models, stays on topic, switches models when one fails.
- **Admin panel:** job applications in an editable table with history and undo, chat transcripts, contact emails.
- **Claude connector (MCP):** Claude reads and updates the same table under the same sign-in.
- **Fast by default:** every page is prerendered, in English, Ukrainian and Russian.

## Stack

| Folder | What it is |
|---|---|
| `client/` | Site: React 19, TypeScript, Vite, Cloudflare Pages |
| `api/` | API and admin panel: Hono on Cloudflare Workers, D1 with Drizzle, OpenRouter |
| `contract/` | HTTP tests that run against any API address |
| `shared/` | CV content used by the site and the assistant |

How the parts fit together: [docs/architecture.md](docs/architecture.md).

## Run locally

Needs Node.js 22.19 or newer.

```bash
make install
make dev        # site on localhost:5173, API on localhost:5000
```

Local config, never committed:

- `client/.env` - copy `client/.env.example`.
- `api/.dev.vars` - `IP_HASH_SALT` (16+ characters), `OPENROUTER_API_KEY`, and `CORS_ORIGINS` with `http://localhost:5173` added.

Other commands: `make test`, `make lint`, `make format`, `make contract`. Run `make help` for the full list.

## Deploy

Merging to `main` deploys everything:

- **Site:** Cloudflare Pages builds it on every push.
- **API and admin panel:** the `API` workflow runs the checks, applies D1 migrations and deploys both Workers. It needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets. `make deploy-api` does the same by hand.

The `staging` branch deploys the site and the admin panel to closed staging addresses. The staging admin has its own database.

Secrets are set with `npx wrangler secret put <NAME>` from `api/`. The admin panel reads its guests from `ADMIN_GUEST_EMAILS`, comma separated.

## License

The code is under the [ISC license](LICENSE). The CV texts, photos and company logos are not part of it.
