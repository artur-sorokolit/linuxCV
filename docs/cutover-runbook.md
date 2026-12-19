# Cutover runbook: api.artur-sorokolit.uk from Render to the Worker

Status: done on 2026-12-18. Kept as a record and for the rollback section.

For the agent doing the cutover. Read all of it before you start. Follow the steps in order, and stop and report if any check fails.

## Context

- Repo: `/home/artur/work/linuxCV`, branch `feat/api-on-workers`. The new API lives in `api/` and is a Hono app on Cloudflare Workers.
- The Worker `linuxcv-api` is already deployed on `api-next.artur-sorokolit.uk`, with D1 database `linuxcv` (id `388e8b7e-1eb3-4629-90da-26f9a30eab1a`). All migrations (0000 to 0005) are applied remotely, and the contract suite passes there.
- The live site (Cloudflare Pages, project `artur-sorokolit`, domain `artur-sorokolit.uk` only) calls `https://api.artur-sorokolit.uk`, which is set in the Pages env var `VITE_API_URL`. That hostname is a DNS CNAME to Render today. **The cutover points that hostname at the Worker. The site needs no change and no redeploy.**
- The owner decided that all existing data is junk: no backup, no import from Neon, and D1 starts empty.
- Full plan and history: `docs/api-on-workers.md`.

## Hard rules

- Reply to the owner in English, in short business terms.
- Edit existing files only with the Edit tool (Read first). Do not use sed, python or cat redirects to edit files.
- Never add a `Co-Authored-By` line or any other AI attribution to commits. Use plain English imperative messages, one logical change per commit. Never amend.
- Do not push, merge or touch `main` unless the owner explicitly says so in this session (see step 10).
- Do not delete or change Neon, the Render service, `server/` or `render.yaml`. They are the rollback path.
- Never read `.env` files.
- **Privacy guard:** `api/wrangler.jsonc` and `api/worker-configuration.d.ts` contain the owner's email. A hook blocks Bash commands that print those files. Do not `cat` or `grep` them in Bash. Use the Read and Edit tools. When a wrangler command prints bindings, pipe it through `grep -v -i "@\|CONTACT_"`.
- Stop servers only by pid, never with `pkill -f`.
- The WAF rule blocks more than 20 requests per 10 s per IP on `/api/`. Run the contract suite one file at a time with `sleep 12` between files.

## Known values (checked 2026-12-18)

| What | Value |
|---|---|
| Zone `artur-sorokolit.uk` id | `3b9587116d9f6459c9dd46a4da1966d1` |
| DNS record to remove | id `93eab2cc0a21c63ab4e0be02e1cb5bce`, `CNAME api.artur-sorokolit.uk -> linuxcv-api.onrender.com`, proxied **false**, ttl 1 (auto) |
| Rate limit ruleset id | `2df058a012464f969a3f7ac3d1072a7c` (phase `http_ratelimit`) |
| WAF rule id | `6bb7acfed1084a06ad9200a9220023d5` |
| WAF rule today | expression `(http.host eq "api-next.artur-sorokolit.uk" and starts_with(http.request.uri.path, "/api/"))`, action `block`, characteristics `["cf.colo.id","ip.src"]`, period 10, requests_per_period 20, mitigation_timeout 10, description `API flood guard: 20 requests per 10s per IP` |
| Worker `CORS_ORIGINS` | `https://artur-sorokolit.uk`, which is correct, because the site has no other domain |

Use the Cloudflare MCP tool (`mcp__claude_ai_Cloudflare__execute`) for the DNS and WAF calls. Use `npx wrangler` from `api/` for deploys and D1.

## Step 1. Preflight

1. `cd /home/artur/work/linuxCV && git status --short && git branch --show-current`. The tree must be clean and on `feat/api-on-workers`.
2. In `api/`, run `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm test`. All must pass (29 files, 264 tests at the time of writing). Show the output to the owner.
3. `npx wrangler whoami` must show a logged-in account. If not, ask the owner to run `npx wrangler login` and stop.
4. `npx wrangler d1 migrations list linuxcv --remote` must say no migrations to apply.
5. `curl -s https://api-next.artur-sorokolit.uk/health` must return `{"status":"ok"}`.
6. Re-check the DNS record and the WAF rule with the Cloudflare API. If they differ from the table above, stop and report.

## Step 2. Add the production hostname to the Worker config

1. Read `api/wrangler.jsonc` with the Read tool. Find this line:
   `"routes": [{ "pattern": "api-next.artur-sorokolit.uk", "custom_domain": true }],`
2. Use Edit to make it:
   `"routes": [{ "pattern": "api-next.artur-sorokolit.uk", "custom_domain": true }, { "pattern": "api.artur-sorokolit.uk", "custom_domain": true }],`
3. Run `npx prettier --check wrangler.jsonc` if prettier covers it. Otherwise keep the formatting identical.
4. Do not deploy yet. Wrangler refuses to attach a custom domain while a DNS record for that name exists.

## Step 3. Empty the D1 database

From `api/`:

```
npx wrangler d1 execute linuxcv --remote --command "DELETE FROM chat_messages; DELETE FROM chat_sessions; DELETE FROM visitors; DELETE FROM contacts; DELETE FROM web_vitals; DELETE FROM rate_events;"
```

Order matters because of the foreign keys (messages, then sessions, then visitors). Verify that every count is 0:

```
npx wrangler d1 execute linuxcv --remote --json --command "SELECT (SELECT count(*) FROM visitors) v, (SELECT count(*) FROM chat_sessions) s, (SELECT count(*) FROM chat_messages) m, (SELECT count(*) FROM contacts) c, (SELECT count(*) FROM web_vitals) w, (SELECT count(*) FROM rate_events) r"
```

## Step 4. Switch the hostname (the only moment of downtime)

Do 4.1 and 4.2 right after each other.

4.1 Delete the Render CNAME:

```js
async () => cloudflare.request({ method: 'DELETE', path: '/zones/3b9587116d9f6459c9dd46a4da1966d1/dns_records/93eab2cc0a21c63ab4e0be02e1cb5bce' })
```

4.2 Deploy the Worker from `api/`:

```
npx wrangler deploy 2>&1 | grep -v -i "@\|CONTACT_" | tail -12
```

The output must list both `api-next.artur-sorokolit.uk (custom domain)` and `api.artur-sorokolit.uk (custom domain)`. Wrangler creates the proxied DNS record and the certificate itself.

4.3 Wait for it to serve. The certificate can take a few minutes:

```
for i in $(seq 1 30); do curl -s -m 5 https://api.artur-sorokolit.uk/health && break; sleep 10; done
```

You must see `{"status":"ok"}`. If nothing works after about 10 minutes, roll back (see Rollback) and report.

4.4 Confirm that the Worker is the one answering, not Render. Responses must carry a `content-security-policy: default-src 'none'; frame-ancestors 'none'` header, which the old server never sent:

```
curl -s -D - -o /dev/null https://api.artur-sorokolit.uk/health | grep -i -E "content-security|server"
```

## Step 5. Move the flood rule to cover both hostnames

The Free plan allows only one rate limiting rule, so widen its expression. The PATCH replaces the whole rule, so send every field:

```js
async () => cloudflare.request({
  method: 'PATCH',
  path: '/zones/3b9587116d9f6459c9dd46a4da1966d1/rulesets/2df058a012464f969a3f7ac3d1072a7c/rules/6bb7acfed1084a06ad9200a9220023d5',
  body: {
    description: 'API flood guard: 20 requests per 10s per IP',
    expression: '(http.host in {"api.artur-sorokolit.uk" "api-next.artur-sorokolit.uk"} and starts_with(http.request.uri.path, "/api/"))',
    action: 'block',
    ratelimit: { characteristics: ['cf.colo.id', 'ip.src'], period: 10, requests_per_period: 20, mitigation_timeout: 10 },
    enabled: true,
  },
})
```

Read the rule back and confirm the new expression.

## Step 6. Contract suite against production

Tell the owner first: the contact tests send one real email to their inbox, which is expected.

```
cd /home/artur/work/linuxCV/contract && for f in tests/*.test.ts; do echo "== $f"; CONTRACT_BASE_URL=https://api.artur-sorokolit.uk npx vitest run "$f" 2>&1 | grep -E "Tests |FAIL|×"; sleep 12; done
```

Expected result: 35 passed and 2 skipped (the live chat test and the local-only rate limit test).
- If a file fails with HTML or `error code: 1015`, that is the WAF rule. Wait 15 s and rerun only that file.
- Any other failure: stop, report, and decide with the owner whether to roll back.

## Step 7. Empty D1 again

The contract run left test rows. Repeat step 3 (the delete and the zero-count check).

## Step 8. Manual check by the owner

Ask the owner to open https://artur-sorokolit.uk, ideally in a private window, and:
1. open the chat, send a question about Artur and get an answer;
2. send the contact form and confirm the email arrives;
3. browse a few pages, which sends web vitals.

Then confirm that rows appeared:

```
npx wrangler d1 execute linuxcv --remote --json --command "SELECT (SELECT count(*) FROM chat_messages) m, (SELECT count(*) FROM contacts) c, (SELECT count(*) FROM web_vitals) w"
```

Check the Worker logs for errors with `npx wrangler tail linuxcv-api --format pretty`. Run it in the background, stop it by its task id, and look for `request.failed` or `llm.model_failed` events.

## Step 9. Record and commit

1. Use Edit on `docs/api-on-workers.md`. Add a "Step 11 done (date)" entry under Progress: the hostname now points to the Worker, the WAF rule covers both hostnames, D1 started empty, the contract results, and how to roll back.
2. Commit on `feat/api-on-workers`: `git add api/wrangler.jsonc docs/api-on-workers.md && git commit -m "Point api.artur-sorokolit.uk at the Worker"`. No attribution line.

## Step 10. Merge (only with the owner's explicit yes)

Ask the owner whether to merge `feat/api-on-workers` into `main` and push. Warn them about two things:
- Local `main` has one unpushed commit of theirs (`fix: new link preview photo, localized 404 pages, maximized windows above taskbar`). Pushing `main` publishes it on the site, because Pages auto-deploys `main`.
- Render also redeploys `server/` from `main`. That is harmless, because `server/` is unchanged.

If they say yes:

```
git checkout main && git merge --no-ff feat/api-on-workers -m "Merge the API on Workers" && git push origin main
```

Then check that the Pages deployment for `main` succeeds (Cloudflare API: `GET /accounts/{account_id}/pages/projects/artur-sorokolit/deployments`).

## Rollback (takes about a minute)

1. Use Read and Edit to remove the `api.artur-sorokolit.uk` route from `api/wrangler.jsonc`, then run `npx wrangler deploy`. Wrangler detaches the custom domain and deletes its DNS record. If wrangler does not remove it, find the Worker custom domain through the API (`GET /accounts/{account_id}/workers/domains`) and `DELETE` it.
2. Recreate the old record:

```js
async () => cloudflare.request({ method: 'POST', path: '/zones/3b9587116d9f6459c9dd46a4da1966d1/dns_records', body: { type: 'CNAME', name: 'api.artur-sorokolit.uk', content: 'linuxcv-api.onrender.com', proxied: false, ttl: 1 } })
```

3. `curl -s https://api.artur-sorokolit.uk/health`. Render's free plan sleeps, so the first answer can take about 30 s. The response must not have the `content-security-policy` header.
4. Optionally restore the WAF expression to api-next only, as in the table above.

## Out of scope for this session

- Backups to R2 (postponed by the owner).
- Turning off Render or Neon (a separate decision after a week or two).
- Updating the Makefile so `make dev` starts the Worker.
- Streaming chat replies with a terminal-style block cursor. This is the next feature, so plan it first and get the owner's approval.
