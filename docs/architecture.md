# Architecture

How linuxCV is put together and why. For setup and commands see the [README](../README.md).

## Overview

| Part | Where it runs | Address |
|---|---|---|
| Site (`client/`) | Cloudflare Pages | `artur-sorokolit.uk` |
| API (`api/src/index.ts`) | Worker `linuxcv-api` | `api.artur-sorokolit.uk` |
| Admin panel (`api/src/admin/`) | Worker `linuxcv-admin` | `admin.artur-sorokolit.uk`, behind Cloudflare Access |
| Database | D1 `linuxcv`, shared by both Workers | |
| Backups | R2 bucket `linuxcv-backups`, private | |

Everything fits the free plans of Cloudflare and OpenRouter.

## Content

CV facts live in `shared/data/`, the texts in `shared/content/` as Markdown in English, Ukrainian and Russian. `shared/data/siteContent.ts` joins and validates them, so a missing file or field fails the build.

The site renders this content, and the assistant gets its English version in the system prompt. `npm run content` in `api/` copies it into the Worker build.

## Site

- Two faces: a landing page on `/` and a Linux desktop on `/desktop`. Every window has its own address in three languages.
- `seo/prerenderPlugin.ts` renders every page to HTML at build time, with metadata, structured data and preloads for the fonts of the first screen.
- `core/os/` holds the window state, `core/routing/` keeps it in step with the address, `features/` holds the content of the windows and the landing page.
- The chat keeps a reply in the chat it was asked in. Leaving a chat does not cancel the reply: the server finishes and saves it.

## API

Requests go through `routes/` to services and then to repositories.

- `ports/` describes what the services need: repositories, mailer, limiter, settings. Only `infrastructure/` knows about D1, Drizzle and Cloudflare email.
- `composition/` creates the long-lived services. The model catalogue and the prompt are cached per isolate, everything else is per request.
- Errors have one shape: `{ success: false, error: { message, code } }`. Details of server faults go to the logs only.
- `contract/` tests the HTTP behaviour from the outside, against any address.

### Chat

1. The visitor is a random token from the browser. The server stores a salted hash of the IP and coarse browser facts, never the address itself.
2. A cached answer to a suggested question is returned at once and costs nothing.
3. Otherwise the message is charged to the 5-minute and daily limits, and a small model checks that the question is about Artur.
4. The main model answers as a stream. If it fails before the first word, the next free model takes over.
5. The question and the answer are saved together in one D1 batch, so parallel messages cannot mix.

### Hourly job

`housekeeping.ts` runs every hour: it makes the backup of the day, then removes old rate counters and conversations past the retention period, and fills missing suggestion answers.

## Admin panel

A second Worker with server-rendered pages. Access lets in the owner and invited guests by a code sent to their email, and the Worker checks the signed token on every request.

- Browser code is in `api/admin-client/` and is bundled into the Worker. The design rules are in [`.interface-design/system.md`](../.interface-design/system.md).
- `/mcp` is the connector that lets Claude read and edit the job applications under the same sign-in.
- Every change to an application is stored with its author and can be undone.

## Backups

The first hourly run of a day saves all tables to `database/<date>.json` in R2. Copies expire after 90 days. D1 also has its own point-in-time restore for the last 7 days.

To restore into an empty database:

```bash
cd api
npx wrangler r2 object get linuxcv-backups/database/2026-12-28.json --file backup.json --remote
npm run --silent backup:sql -- backup.json restore.sql
npx wrangler d1 migrations apply <database> --remote
npx wrangler d1 execute <database> --file restore.sql --remote
```

Backups hold personal data. Delete the local files when you are done.

## Things worth knowing

- D1 has no interactive transactions. Statements that belong together go into one `batch()`.
- `drizzle` returns wrong columns from `db.batch()` when a select has computed columns with the same SQL text. Run such selects separately.
- The Rate Limiting binding does not limit anything on the free plan, so exact limits are counted in D1 and floods are stopped by a WAF rule.
- Pages and the Workers deploy in parallel. An API change must keep working with the site that is already live.
