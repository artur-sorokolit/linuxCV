# API on Cloudflare Workers with Hono

Status: cutover done on 2026-12-18. `api.artur-sorokolit.uk` runs on the Worker; phase 2 is in progress (streaming shipped on 2026-12-19).

### Progress (2026-12-18)

- **Step 0 done.** Email Routing is on, with MX records, a single SPF record (`include:_spf.mx.cloudflare.net ~all`), DMARC `p=reject` and the Cloudflare DKIM key. R2 is enabled.
- **Step 1, local part done:**
  - 25 parallel turns on local D1 numbered 1–50 with no gaps or duplicates, and each question sits next to its answer;
  - a batch with a failing statement rolls back completely;
  - `@hono/zod-validator` 0.9 works with Zod 4;
  - `@cloudflare/vitest-plugin` 1.13 works with Vitest 4.1;
  - the API bundle is 1,005 KiB, or 170 KiB gzipped, against the 3 MB compressed Free limit.

  Remote part, checked on `api-next` the same day:
  - CPU time is 0–2 ms per request, 12 ms at most on a cold start.
  - **The Rate Limiting binding did not limit anything on Free.** 50 vitals beacons against a limit of 10 per minute and 60 API calls against 40 per minute all passed, while the same code returns 429 locally. The bindings were later removed from the code.
  - Instead, the zone has one WAF rate limiting rule (the Free plan allows one): requests to `/api/` on `api-next.artur-sorokolit.uk` above 20 per 10 s per IP are blocked for 10 s. Checked: the 21st request gets 429. The block is Cloudflare's own plain text response (`error code: 1015`) without CORS headers, so the browser sees a network error.
  - **At cutover, change the rule's host to `api.artur-sorokolit.uk`.**
  - Contact (3 per hour) and the daily chat cap use D1 counters as planned, because they must be exact.
  - Still open: the `seq` test on remote D1 (step 7, when chat is ported).
- **Step 2 done.** The contract suite lives in `contract/` and runs with `make contract CONTRACT_BASE_URL=...`. It has 36 tests plus 1 live chat test behind `CONTRACT_LIVE_CHAT=1`, and all of them pass against the old server.
- **Step 3 done.** `api/` uses Hono 5, Wrangler 4, D1 with Drizzle 0.45 and drizzle-kit 0.31, Vitest 4.1 with the Cloudflare plugin, ESLint and Prettier.
- **Step 4 done.** The Worker `linuxcv-api` and the D1 database `linuxcv` are deployed on `api-next.artur-sorokolit.uk`, and the migration is applied remotely. Health, vitals and the shared HTTP checks pass the contract suite there (11 of 12; the remaining one needs the contact route).
  - Cloudflare rejects requests that carry their own `cf-connecting-ip` (error 1000). The contract suite therefore sets a fake client IP only against localhost, and the contact rate limit test runs only locally.
- **Step 5 done (2026-12-18).** `POST /api/contact` runs on `api-next`:
  - `contacts` table with `ip_hash` (salted SHA-256, first 16 hex chars, the same algorithm as the old server);
  - the 3-per-hour limit is one atomic `INSERT ... SELECT ... WHERE count < 3`, so parallel submissions cannot exceed it (tested with 8 parallel requests);
  - the email goes through the `send_email` binding, which may only send from `contact@artur-sorokolit.uk` and only to the owner's Gmail; it is sent with `waitUntil`, and a failed send is logged without failing the request;
  - the contract suite passes against `wrangler dev` (18 of 18) and against `api-next` (17 passed, the rate limit test is local only);
  - **the inbox test passed:** the message landed in the Gmail inbox (Primary), with SPF, DKIM (`artur-sorokolit.uk`, selector `cf2024-1`) and DMARC (`p=REJECT`) all passing.
  - `IP_HASH_SALT` on `api-next` is a new random value. Before cutover, decide whether to reuse the old server's salt so visitor hashes stay comparable after the data migration.
- **Step 6, schema done (2026-12-18).** Audit of Neon: 5 visitors, 10 sessions, 32 messages, 1 contact, 121 vitals; message counters match. Decisions agreed with the owner:
  - no columns for features that do not exist yet (answer cache, token counts, split user/assistant counters); they arrive with the features in phase 2;
  - `visitors` keeps `token` as the primary key; the unused `label` becomes `note`;
  - the turn status lives on the assistant row only, enforced by a CHECK; the user row gets it through the views;
  - `chat_sessions` gains `reviewed_at` and `owner_note`;
  - the four old views keep their names (`v_conversations`, `v_visits`, `v_messages`, `v_transcript`), and `v_answer_problems` lists refused, failed and slow (over 15 s) answers;
  - D1 supports `group_concat(... ORDER BY ...)` and window functions, so the views port almost one to one.

  Applied on `api-next`. Mapping the old data is part of the step 8 rehearsal.
- **Step 7 done (2026-12-18).** All chat routes run on `api-next`, and the owner's manual pass there is accepted. A cron purges old rate limit events and, when `CHAT_RETENTION_DAYS` is above 0, old conversations. Since 2026-12-19 it runs hourly (`17 * * * *`) and also fills missing suggestion answers, so the cache is warm within an hour of a deploy or a prompt change.
- **Review of steps 4-7 done (2026-12-18):**
  - the Rate Limiting bindings are removed; one D1 limiter (`rate_events`, one atomic insert per allowed request) serves chat (20 per 5 min) and contact (3 per hour), and the WAF rule covers floods;
  - config is loaded and the IP is hashed once per request;
  - the LLM services are built once in a composition root and injected;
  - all D1 queries go through the Drizzle builder, and logs are structured objects with an `event` field;
  - the unused `openrouter` secret is deleted; `api-next` keeps `IP_HASH_SALT` and `OPENROUTER_API_KEY`.
- **Step 8 done (2026-12-18), data migration rehearsal:**
  - `LEGACY_DATABASE_URL=... npx tsx scripts/writeLegacyImport.ts out.sql` reads Neon in one read-only snapshot and writes plain inserts; `wrangler d1 execute --file out.sql` applies them. The script was deleted with Neon on 2026-12-19, because the owner chose to start D1 empty.
  - Conversion: times become D1 ISO text, the outcome stays on the answer only, `label` becomes `note`, the bot flag becomes 0/1, the one old contact gets the address hash `unknown`, original ids are kept.
  - Run on a fresh local D1 and on a temporary remote D1 (`linuxcv-rehearsal`, deleted afterwards): 5 visitors, 10 sessions, 32 messages, 1 contact, 121 vitals, the same as Neon. Counters match, message numbering has no gaps, no foreign key violations.
  - `v_conversations`, `v_visits`, `v_messages` and `v_transcript` match Neon row by row. `v_answer_problems` lists 1 failed and 3 slow answers, the same as Neon.
  - The comparison found a bug in `v_messages`: the answer's model and latency showed on the question row. Fixed in migration 0005 and applied on `api-next`.
  - Neon also has `v_web_vitals_p75`, which has no D1 counterpart yet.
- **Step 9 done (2026-12-18), security review:**
  - fine: bound parameters only, session ownership on every chat route, user text only in the user role, markdown without raw HTML on the client, escaped contact email, CORS for the site origin only, `workers.dev` and preview URLs off, salt of at least 16 chars required, no secrets in the git history, 0 production dependency vulnerabilities;
  - fixed: vitals limited to 30 beacons a minute per IP hash in D1, CSP `default-src 'none'; frame-ancestors 'none'`, guard tests for SQL injection and prompt injection;
  - accepted by the owner: a paid model can be requested when the catalog is down (the OpenRouter account has no credit), no daily chat cap yet (added on 2026-12-19);
  - open: the reply filter blocks only code dumps, not system prompt leaks; chat markdown loads external images; no Dependabot.
- **Step 11 done (2026-12-18), cutover:**
  - `api.artur-sorokolit.uk` now points at the Worker `linuxcv-api` (a second custom domain next to `api-next`). The Render CNAME was removed. For about a minute after the deploy Render still answered, until the edge caught up;
  - the WAF flood rule covers both `api` and `api-next`;
  - D1 started empty (no import from Neon, the owner decided the old data is junk);
  - contract suite on production: 35 passed, 2 skipped. The owner's manual check confirmed the chat answers and stores messages in D1; the contact form and web vitals were not tried from the browser, only by the contract suite;
  - Render, Neon and the old `server/` were kept as the rollback path until 2026-12-19, then deleted. There is no rollback to them anymore.
- **Phase 2, streaming done (2026-12-19, PR #13):** `POST /api/chat/stream` answers with Server-Sent Events, the site prints the reply as a terminal line with a one-character cursor. The Worker was deployed before the merge, because Pages publishes `main` on its own and the new site needs the new route.
- **Deploys today:** Pages builds the site from `main` automatically, and the `API` workflow deploys the Worker from `main` after its checks pass (step 14). Both run in parallel, so API changes must keep working with the live site.
- **Version notes:**
  - Hono 5 deprecates `createMiddleware`; use `defineMiddleware` from `hono/handler`. `defineHandler` with built-in validation is experimental, so it is not used.
  - Drizzle's docs push the 1.0 RC; the stable 0.45 line is used instead.
  - Cloudflare now recommends the new `cf` CLI for new projects. Wrangler stays, because it is stable and the plan is built on it.

## Why

The API runs on Render's free plan, which sleeps when idle. The first chat reply after a quiet period took 17.4 s on the live site. Workers start in milliseconds and never sleep, and the domain is already on Cloudflare.

The target is a Cloudflare-only stack: Workers for the API and the site, D1 for data, R2 for backups and media, KV for caches, Turnstile against bots, Access for the admin. After cutover nothing runs on Render or Neon.

### Live state (checked 2026-12-19)

- The site is the Pages project `artur-sorokolit`, built from `main`.
- The API is the Worker `linuxcv-api` on `api.artur-sorokolit.uk` and `api-next.artur-sorokolit.uk`, with the D1 database `linuxcv`.
- R2 is enabled but holds nothing yet.
- Render (`linuxcv-api`), Neon (`linux-cv`) and the `server/` folder were removed on 2026-12-19.

## 1. The current backend

### Shape

```
index.ts            boot: connect DB, run migrations, start retention timer, listen, signals
app.ts              Express: helmet, cors, json(32kb), /health, /api + apiLimiter, errorHandler
routes/             chat, contact, vitals routers with per-route limiter + zod validate
controllers/        thin async functions: read req, call a service, write res, next(error)
services/           ChatService, ContactService, EmailService, VitalsService, prompt, refusal, retention
services/llm/       OpenRouterService (fallback over models), ModelsService (catalog + cooldowns),
                    OpenRouterScopeGate, contextWindow, replyFilter, openrouterApi
repositories/       PostgresChatRepository, PostgresVitalsRepository
db.ts               DatabaseService singleton: pg Pool, Db/DbExecutor interfaces, transaction()
migrations/         forward-only SQL files, checksum ledger, advisory lock, run at boot
validation/         zod schemas per endpoint
utils/              clientIp, ipHash, userAgent, visitorToken, visitorFootprint, httpError, escapeHtml
config/             env.ts (dotenv + zod at import time), llm.ts (models, limits, prompt getter)
```

About 2,100 lines of source and 191 tests.

### Database today (Neon)

- Tables: `chat_sessions`, `chat_messages`, `visitors`, `web_vitals`, `contacts`, `migrations`.
- Views: `v_conversations`, `v_messages`, `v_transcript`, `v_visits`, `v_web_vitals_p75`.

### What is already good and must survive

- Layering is clear: HTTP, services, repositories. `ChatService` takes its repository, LLM provider and scope gate through the constructor, and its tests swap them out.
- Ports exist where they matter: `ChatRepository`, `VitalsRepository`, `LLMProvider`, `ScopeGate`, `Db`.
- Inputs are validated at the edge with zod. 5xx details are hidden from visitors.
- Privacy by construction: only a salted IP hash and coarse user-agent facts are stored.
- A chat turn is written atomically, so two parallel turns cannot take the same `seq`.
- Migrations are forward-only and checksummed.
- The LLM layer is careful: model fallback within a 45 s budget, per-model and account-wide rate-limit cooldowns, a context-window budget, a cheap scope gate in front, and a reply filter behind.

### What is inconsistent or blocks Workers

| # | Problem | Effect |
|---|---|---|
| 1 | Config is read from `process.env` at import time | Workers pass `env` per request, there is no global env at import |
| 2 | Half the classes use constructor injection, half reach for module singletons (`getDb()` inside every repository method, `config` inside `EmailService`, `OpenRouterService`, `ModelsService`, `ipHash`) | Hidden dependencies, tests need module mocks, no single composition root |
| 3 | `ContactService` writes SQL itself, there is no contact repository | The one service that breaks the layering |
| 4 | Errors are plain `Error` objects with `status`/`code` glued on by `Object.assign`, the handler duck-types them | No error vocabulary, easy to forget a field |
| 5 | Two copies of the OpenRouter HTTP call (main chat and scope gate), both on axios | Duplication, axios is unnecessary where `fetch` is native |
| 6 | Node-only APIs: `fs` for content and migrations, `crypto.createHash`, `nodemailer` over SMTP, `setInterval`, process signals | None of these exist in a Worker |
| 7 | Process-memory rate limiting (`express-rate-limit`) | Workers run many short-lived isolates, memory is not shared |
| 8 | Migrations run at boot | A Worker has no boot; every isolate would try |
| 9 | Postgres-specific SQL: `FOR UPDATE`, interactive transactions, `percentile_cont`, `NOW()`, `::interval` | D1 is SQLite and supports none of these |
| 10 | Explanatory comments throughout | The project rule is no comments; the intent has to move into names and tests |

## 2. Target architecture

### Scope

- **One Hono Worker serves every endpoint:** health, vitals, contact and chat. Chat does not get its own service. The backend is about 2,100 lines, and leaving any part on Render would keep the sleeping server and duplicate code.
- **Two phases.**
  - **Phase 1** is a straight port with minimal changes. The code keeps today's service classes and its repository interfaces. Only the parts Workers force are replaced: HTTP framework, storage, mail, scheduling, rate limits and content loading.
  - **Phase 2** starts after cutover is green on the contract suite. It is the full restructure: domain, ports and composition, `AppError` classes, plus the new features in section 4.
- **Migration by risk.** The order is health and vitals, then contact, then chat last. Each part is deployed to `api-next.artur-sorokolit.uk` and must pass the contract suite before the next part starts.

### Runtime pieces

| Concern | Now | Target |
|---|---|---|
| HTTP | Express 5 on Render | Hono on Workers, custom domain `api.artur-sorokolit.uk` |
| Database | Neon Postgres via `pg` Pool | D1 through Drizzle ORM (`drizzle-orm/d1`) |
| Migrations | SQL files applied at boot | Schema in code, migration SQL generated by `drizzle-kit`, applied with `wrangler d1 migrations apply` in CI before deploy |
| Contact email | nodemailer + Gmail app password | `send_email` binding from `contact@artur-sorokolit.uk` |
| Retention and backups | `setInterval` | Cron Triggers, `scheduled()` handler |
| Rate limits | express-rate-limit in memory | One WAF rate limiting rule for floods, plus one exact D1 limiter for chat and contact |
| Assistant content | `fs` at boot | Generated JSON at build from the same `shared/` loader |
| Caches | Process memory | Isolate memory for hot data, KV or D1 for the answer cache |
| Logs | Render dashboard | Workers Logs, one JSON line per event |
| Site | Cloudflare Pages | Workers Static Assets (phase 2) |

The Rate Limiting binding does not enforce on Free (see Progress), so it is not used. The WAF rule blocks more than 20 requests per 10 s per IP on `/api/`. The D1 limiter keeps today's limits per IP hash: chat 20 per 5 min, contact 3 per hour.

### Storage: D1 with Drizzle

- Services depend only on repository interfaces in `ports/`. No SQL, driver type or database client exists outside `infrastructure/db`.
- The schema is defined once, in Drizzle. `createDb(env)` is the only place that picks the driver. Switching databases later means a new adapter and new config, nothing else.
- SQLite types:
  - timestamps are ISO text, or unix ms where they are sorted or compared often;
  - booleans are `0/1`;
  - JSON is stored as text.
- D1 has no `SELECT ... FOR UPDATE` and no interactive transactions. Several statements commit together only through `batch()`, which runs them in one transaction. A chat turn is therefore one atomic batch:
  1. `INSERT ... SELECT COALESCE(MAX(seq), 0) + 1` for the user message;
  2. the same for the assistant message;
  3. update the session counters.

  `UNIQUE(session_id, seq)` turns a race into a constraint error, and the turn is retried once. The spike tests this under parallel requests.
- Free plan limits to keep in mind: 5 million rows read and 100,000 rows written per day, 500 MB per database, Time Travel for 7 days.
- Repository tests run against local D1 (Miniflare). Domain tests keep in-memory fakes.

### Chat data model

The chat tables get their own migration before chat is ported. The first step is an audit of today's tables and views: what is redundant, and what is missing for reviewing conversations.

**`visitors`**
- `id`, `token` (unique)
- `ip_hash` (indexed, not unique)
- `first_seen_at`, `last_seen_at`
- `ua_summary`, `country`, `note`

**`chat_sessions`**
- `id`, `visitor_id`, `title`, `model`
- `created_at`, `last_message_at`
- `user_message_count`, `assistant_message_count`
- `reviewed_at`, `owner_note`

**`chat_messages`**
- `id`, `session_id`, `seq`, `role` (`'user' | 'assistant'`), `content`, `created_at`
- Assistant rows only: `model_used`, `latency_ms`, `tokens_in`, `tokens_out`, `refused`, `filtered`, `cached`, `error_code`
- Indexes: `(session_id, seq)` unique, `(created_at)`

**Views.** Drizzle does not port views. Each view that is still needed becomes either a SQLite view in a migration or a typed query in the admin repository. Its results are checked against Postgres on a copy of real data. SQLite has no `percentile_cont`, so the web vitals p75 is computed with `ORDER BY` plus `LIMIT/OFFSET`, or in code.

New views for reviewing conversations:

| View | Shows |
|---|---|
| `v_sessions_inbox` | Sessions newest first, with the first user question, message counts and whether it was reviewed |
| `v_session_questions` | User messages only |
| `v_session_transcript` | Question and answer side by side, with their flags |
| `v_answer_problems` | Refused, filtered, errored and slow answers |

**The HTTP contract stays the same.**
- `message_count` in responses is `user_message_count + assistant_message_count`.
- `status` in the history is derived from the assistant row: `error_code` → `error`; `refused` or `filtered` → `refused`; otherwise `ok`.
- The model context takes only exchanges whose answer is `ok`, as today.

An admin page on top of these views is a later step.

**Data migration.** A one-off script exports `chat_sessions`, `chat_messages`, `visitors`, `web_vitals` and `contacts` from Neon into the new schema. The old `migrations` table is not ported, because drizzle-kit owns migrations now.
- It is rehearsed on a copy first.
- It is verified by row counts and by comparing view outputs between Postgres and D1.
- It runs one final time at cutover.

### Layers and folders

A new `api/` package next to `server/`. Both run in parallel.

Phase 1 keeps today's shape and adds only the boundaries the storage switch needs:

```
api/src/
  index.ts                     export default { fetch, scheduled }
  app.ts                       Hono app, global middleware, route mounting, onError, notFound
  routes/                      health, vitals, contact, chat (replace routes + controllers)
  middleware/                  requestContext, rateLimit (D1), validate (zod, our error shape)
  services/                    ChatService, ContactService, VitalsService, llm/* ported with minimal edits
  ports/                       ChatRepository, ContactRepository, VitalsRepository, Mailer
  infrastructure/
    db/                        schema.ts (Drizzle), createDb(env), D1*Repository
    mail/                      CloudflareMailer
  config.ts                    Config.fromEnv(env)
  scheduled/                   retention, backup
api/migrations/                generated by drizzle-kit, applied by wrangler
```

Phase 2 moves to the full layering:

```
api/src/
  http/                        appEnv, factory, middleware, routes, validation
  domain/                      errors (AppError + subclasses), chat, contact, vitals, visitor
  ports/                       repositories, ChatModel, ScopeGate, Mailer, AnswerCache, Clock
  infrastructure/              db (Drizzle/D1), openrouter, mail, content, cache, ai (Workers AI)
  composition/                 Config, IsolateContainer, RequestScope
  scheduled/                   ChatRetentionJob, BackupJob
```

### Rules the layers follow

Phase 1 applies the first three rules. Phase 2 applies all of them.

- No SQL, driver type or `env` access outside `infrastructure/` and `config`. Services get their dependencies through constructors.
- Errors keep the response shape `{ success: false, error: { message, code } }`. Anything unexpected becomes a generic 500, exactly like today.
- Web standards only:
  - `fetch` with `AbortSignal.timeout` instead of axios;
  - `crypto.subtle.digest` for the IP hash;
  - `crypto.randomUUID()` instead of `uuid`;
  - `executionCtx.waitUntil` for work after the response (contact email, saving a streamed reply).
- `domain` imports nothing from `infrastructure` or `http`, and `composition` is the only place that calls `new` on infrastructure classes.
- Two lifetimes:
  - **isolate-scoped:** caches worth keeping between requests (model catalog with cooldowns, scope-gate verdicts, the built prompt);
  - **request-scoped:** anything bound to a request.
- Errors are classes. Services throw `NotFoundError('SESSION_NOT_FOUND')`, and one `app.onError` maps every `AppError`.
- Handlers are a few lines: validated input in, one service call, a response out.

### How a chat request flows

```
POST /api/chat
  WAF rule                          ->  more than 20 requests per 10 s per IP blocked at the edge
  secureHeaders, requestContext (config, salted ip hash), cors(site origin), bodyLimit(32kb)
  visitor                           ->  token from x-visitor-id (400 without it)
  rateLimit(chat, 20 per 5 min)     ->  429 RATE_LIMITED
  validate('json', chatMessageSchema)
  handler: c.json(await chat.processMessage({ visitor, ...input }))
```

### The HTTP contract does not change in phase 1

The client keeps working without a single change:

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/health` | none | `{ status: 'ok' }` or 503 |
| GET | `/api/chat/models` | none | `ChatModel[]` |
| POST | `/api/chat` | `{ message, sessionId, model }`, `x-visitor-id` | `{ reply, modelUsed }` |
| POST | `/api/chat/sessions` | `{ model, title? }`, `x-visitor-id` | 201 `ChatSession` |
| GET | `/api/chat/sessions` | `x-visitor-id` | `ChatSession[]` |
| GET | `/api/chat/sessions/:id/history` | `x-visitor-id` | `StoredMessage[]` |
| POST | `/api/contact` | `{ name, email, message }` | 201 `{ message }` |
| POST | `/api/vitals` | `text/plain` JSON beacon, 4 KB max | 204 |
| any | errors | | `{ success: false, error: { message, code } }` |

## 3. Testing

- **Contract suite first.** HTTP tests for every row above, written against a base URL. The same suite runs against today's Express server, `wrangler dev` and `api-next`. Green everywhere is the cutover gate.
- **Domain unit tests** move over as they are. They use small in-memory fakes that implement the ports, not module mocks.
- **Route tests** through `app.request()` with fake bindings.
- **Repository tests** against local D1 (Miniflare), including the parallel-turn `seq` test.
- **Data migration checks:** row counts and view-by-view comparison between Neon and D1.
- **Security tests:**
  - SQL injection payloads on every input;
  - a suite of known prompt-injection prompts;
  - XSS payloads through chat replies and the contact email.

## 4. Phase 2 features

These start only after cutover is green.

### Streaming

- Implemented as `POST /api/chat/stream`: same request body and middleware as `POST /api/chat`, answers with Server-Sent Events (`delta`, `replace`, `done`, `error`) plus keep-alive pings every 10 s.
- OpenRouter is called with `stream: true`, and the reply filter holds fenced code blocks until they close so an over-limit dump is replaced with a refusal on the fly.
- The full reply is saved before the stream closes; a client disconnect stores the partial answer with `status: error`.
- Model fallback happens only before the first token: the first attempt has 20 s, the whole turn 45 s.
- The JSON `POST /api/chat` contract stays unchanged for rollback.
- The client renders the stream as a terminal line with a typewriter reveal and a one-character cursor, then swaps to normal markdown once the answer is complete.

### Answer cache

- Only stand-alone questions are cached, meaning the first message of a session. Follow-ups are never cached.
- **Exact level:**
  - key = hash(normalized question + content version + prompt version + model);
  - stored in KV or a D1 table;
  - no time-based TTL, because changing the CV content, the prompt or the model changes the key.
- **Optional semantic level:** Workers AI embeddings plus Vectorize, reused above a tuned similarity threshold (start at about 0.92).
- Hits are logged with `cached = 1` and return immediately. A bad cached answer can be deleted from the admin page.

### Scope gate redesign

- The separate LLM gate call is replaced by an embedding classifier: Workers AI embeddings compared against on-topic and off-topic example questions.
- Borderline questions go to the main model, whose system prompt already refuses off-topic questions.
- Verdicts are cached by question hash.
- Optional: Llama Guard on Workers AI against jailbreaks and abuse.
- The output reply filter stays.

### Abuse protection

- Invisible Cloudflare Turnstile before the first chat message. The Worker verifies the token with `siteverify` before it creates a session or calls OpenRouter. Otherwise it answers 403 in our error shape.
- This changes the client and the contract (a token on session creation), so it ships after cutover.
- The WAF rule and the D1 limiter stay. A daily message cap is added in D1: 100 messages in a rolling 24 hours per IP hash, counting messages only, not new sessions. Since 2026-12-19 the 5-minute and daily message limits are charged only when the model has to answer: a cached suggestion answer is free and is served even when the limits or the model quota are spent. Contact stays at 3 per hour per IP hash in D1.

### Backups and analytics

- A daily Cron job exports `visitors`, `chat_sessions`, `chat_messages`, `web_vitals` and `contacts` to R2 as dated JSONL or SQL, with a 90-day lifecycle rule. D1 Time Travel (7 days on Free) is the short-term restore.
- The format loads into DuckDB, a notebook or the admin page without touching production.
- A restore into a fresh local D1 is documented and tested.
- Backups live in a separate private bucket or prefix. R2 will later also hold site media (voice greetings, short videos).
- R2 must be enabled first. The backup job is a cutover prerequisite (step 10), not a phase 2 feature.

### Admin access

- The admin UI and its Claude connector (`/mcp`) sit behind Cloudflare Access: a Google or GitHub account, or an email code. There is no custom login form and no stored password.
- The Worker verifies `Cf-Access-Jwt-Assertion` on every admin request: JWKS signature, `aud`, `iss`, and an email that belongs to the owner or to an invited guest (`ADMIN_GUEST_EMAILS` secret). Otherwise it answers 403.
- Destructive admin actions require POST and a same-origin check.
- Fallback if Access is not used: a passkey or a long random token. Never a hand-rolled password plus JWT.

### Site on Workers

- The Pages project moves to Workers Static Assets.
- The site is a prerendered Vite build, so it needs no SSR adapter. The 404 pages per language map to `not_found_handling: "404-page"`.
- Free limits: 20,000 assets per version, 25 MiB per file.

## 5. Security review before cutover

- **SQL injection:** Drizzle with bound parameters only. Tests with injection payloads on every input.
- **Prompt injection:**
  - user text goes only in the user role and is never concatenated into the system prompt;
  - the model has no tools and no access to D1 or secrets;
  - the reply filter blocks system prompt leaks;
  - a test suite of known injection prompts.
- **XSS:** chat replies are rendered as escaped text or sanitized markdown. The contact email body is escaped.
- **Secrets:**
  - only in Wrangler secrets, including the IP hash salt;
  - scan the git history for leaked keys and rotate any that are found.
- **Headers and limits:**
  - CORS allowlist is the site origin only;
  - `secureHeaders` with a strict CSP;
  - limits on body size, message length and session size.
- **Privacy:** only the salted IP hash is stored. R2 backups are private.
- **Dependencies:** `npm audit` and Dependabot, plus a final security review pass on `api/`.

## 6. Steps

0. **Owner prerequisites in the dashboard:**
   - enable Email Routing for `contact@artur-sorokolit.uk` and verify the Gmail destination;
   - fix DNS for mail:
     - today the zone has SPF `v=spf1 -all`, DMARC `p=reject` and no MX records;
     - Email Routing adds its MX records and needs its own SPF include, which conflicts with `-all`;
     - replace the old SPF record with the one Email Routing requires, so the zone has exactly one SPF TXT record;
     - keep DMARC at `p=reject`, and confirm that mail sent by the Worker's `send_email` binding passes SPF or DKIM alignment for the From address `contact@artur-sorokolit.uk`;
   - enable R2.
1. **Spike.** Confirm what the docs did not settle:
   - whether `send_email` delivers to the verified Gmail on the Free plan;
   - whether the Rate Limiting binding is available on Free;
   - D1 `seq` assignment under parallel requests (the batch plus the unique constraint);
   - Drizzle with D1 views and drizzle-kit migrations through wrangler;
   - `@hono/zod-validator` with Zod 4 (fall back to `@hono/standard-validator`);
   - the Vitest integration package with Vitest 4;
   - the API Worker bundle within the 3 MB compressed Free limit and within 10 ms CPU per request;
   - the static site within the Static Assets limits.

   Measure today's cold start and warm latency as the baseline.
2. **Contract suite** against the current server.
3. **Scaffold `api/`:** wrangler config, TypeScript, ESLint, Prettier, Vitest, D1 binding, Drizzle, `Config`, error shape.
4. **Health and vitals:** schema, repository and routes. Deploy to `api-next` and pass the contract suite.
5. **Contact:**
   - schema with `ip_hash`, D1 limit, `CloudflareMailer`;
   - deploy to `api-next` and pass the contract suite;
   - send a test message through the Worker to the owner address and confirm it lands in the inbox, not spam, with SPF, DKIM and DMARC passing in the message headers. This must pass before cutover.
6. **Chat data model:** audit today's tables and views, write the new schema and views, and map the old data on a copy.
7. **Chat:**
   - port the services, the LLM layer and the repositories;
   - add the retention cron;
   - deploy to `api-next` and pass the contract suite;
   - do a manual chat pass.
8. **Data migration rehearsal:** Neon to D1, then row counts and view comparison.
9. **Security review** (section 5).
10. **Backup cron to R2** and a tested restore. Postponed by the owner on 2026-12-18: the existing data is test data and does not need a backup. D1 Time Travel (7 days) stays the only restore until this step is done.
11. **Cutover:**
    - empty the D1 tables; the Neon data is not imported (owner decision on 2026-12-18), so the import script stays for reference only and the old salt question is moot;
    - point `api.artur-sorokolit.uk` at the Worker and move the WAF rule host;
    - update the Makefile so `make dev` starts the Worker (done in PR #13).

    Render, `server/` and Neon stay untouched as the rollback path. Removing them is a separate decision.
12. **Measure again** and compare with step 1.
13. **Phase 2,** in this order:
    1. full restructure;
    2. Turnstile and the daily cap (the cap is done on 2026-12-19: 100 messages a day per IP hash, error code `DAILY_LIMIT`; Turnstile is open);
    3. streaming (done 2026-12-19);
    4. answer cache;
    5. scope gate redesign;
    6. admin behind Access;
    7. site on Workers.
14. **Deploy the Worker automatically from `main`,** the way Render did before. Done on 2026-12-19 in `.github/workflows/api.yml`, which also checks pull requests and can be started by hand. A GitHub Actions workflow on pushes to `main` that touch `api/` or `shared/`:
    - runs typecheck, lint and tests, and stops on any failure;
    - applies D1 migrations remotely, then runs `wrangler deploy`;
    - needs a Cloudflare API token with Workers and D1 edit rights, created by the owner and stored as a repository secret.

    Pages and the Worker still deploy in parallel, so every API change must stay compatible with the site that is live right now.

## 7. Decisions

- **One Hono Worker for all endpoints,** a Cloudflare-only target stack.
- **New `api/` package next to `server/`.** The old server is not deleted for now.
- **Phase 1 is a straight port;** the full restructure waits until after cutover.
- **Migrate by risk:** health and vitals, contact, chat.
- **D1 with Drizzle.** Hyperdrive and Neon are out of the target.
- **Contact limit:** 3 per hour per IP hash, counted in D1.
- **Contact email** is sent from `contact@artur-sorokolit.uk` through the `send_email` binding. The owner enables Email Routing and replaces the SPF record first; DMARC stays at `p=reject`.
- **Admin** sits behind Cloudflare Access, with no custom login.
