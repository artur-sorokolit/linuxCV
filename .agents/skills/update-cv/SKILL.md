---
name: update-cv
description: Update Artur's CV data (shared/content Markdown in en, uk and ru, plus the facts in shared/data) after a promotion, a job change, a new project, or a tech stack change. Takes pasted LinkedIn text, a CV bullet list, or a plain description of what changed, writes it into the right files in the house style in all three languages, and verifies the build. Use whenever asked to update the CV, the portfolio data, the experience table, the tech stack, the translations, or the assistant's knowledge about Artur.
---

# Updating the CV data

The CV is split into facts and prose.

- **Facts** live in TypeScript in `shared/data/`: ids, dates, tags, links, course
  levels, the graduation year. They are the same in every language.
- **Prose** lives in Markdown with YAML frontmatter in `shared/content/`, one file
  per language: `en.md`, `uk.md`, `ru.md`. Titles, company names, descriptions,
  highlights, bios.

`shared/data/siteContent.ts` joins the two and validates every file: a missing
file or a missing field fails the build with the file name in the error. The client
renders the result for `/`, `/uk/...` and `/ru/...`, and
`api/src/chat/prompt.service.ts` builds the assistant's system prompt from
the English content (`npm run content` in `api/` copies it into the Worker build). There is no database and no admin UI: this is a code change
that ships on the next deploy.

## Files, and what each one feeds

| Facts (`shared/data/`) | Prose (`shared/content/`) | Shows up in |
|---|---|---|
| `profile.ts` (type only) | `profile/<lang>.md`: name, role, location, shortBio; body = extended bio paragraphs | intro, About window, page titles, first line of the prompt |
| `experience.ts`: slug, `start`/`end` as `YYYY-MM`, tags | `experience/<slug>/<lang>.md`: title, company, highlights; body = description | Experience window, prompt |
| `education.ts`: graduation year, courses and levels | `education/<lang>.md`: `degree` group | Education window, prompt |
| `techStack.ts`: category id, colour, tags | `tech-stack/<lang>.md`: category titles | Tech Stack window, prompt |
| `projects.ts`: id, tags, links, card type | `projects/<id>/<lang>.md`: title, subtitle, role, highlights; body = description | Projects window, prompt |
| `contacts.ts` | none | Contact window, prompt |
| `desktop.ts`: project kind and employer, order of cards | `desktop/<lang>.md`: the short texts shown in the desktop windows and terminal (role titles, one-line summaries, key numbers) | Desktop windows, terminal; the full texts above stay in the prompt |
| none | `landing/<lang>.md`: every text of the landing page, plus the title and description of the `/desktop` page; one summary per tech category id | Landing page, `/desktop` metadata |

UI labels (window titles, buttons, form text) are not CV data. They live in
`client/src/i18n/messages/{en,uk,ru}.ts`.

## Every text change lands in three languages

Never edit only `en.md`. Write the Ukrainian and Russian versions in the same
change, translated naturally, not word for word. Spelling rules:

- Ukrainian name: **Артур Сороколіт**. Russian: **Артур Сороколит**. Never mix them.
- Keep technology names, company names and numbers in Latin script and identical
  across languages.
- Periods are generated from the `YYYY-MM` facts and formatted per language, so do
  not write dates in the Markdown.

## A role change lands in three places

A promotion is never one edit. Check all three:

1. `experience.ts`: close the old entry's `end`, add the new entry at the top with
   no `end` (that renders as Present / дотепер / настоящее время), and add its
   `experience/<slug>/` folder with three files.
2. `profile/<lang>.md`: the `role` field, the headline and the opening sentence
   of the system prompt, in all three files.
3. `desktop.ts` and `desktop/<lang>.md`: the short entry with the same slug, shown in
   the Experience window.

If the new role is at the same company, ask whether it should be one entry with an
updated title or two entries showing the progression. Do not decide this alone.

## How the descriptions are written

Match what is already there, do not invent a new register.

- Achievement density. Every sentence carries a system, a technology and where
  possible a number: `4,000+ concurrent dynamic data points at sub-16ms render
  times`, `reducing query overhead 35%`.
- Past tense, active verbs, first word is a verb: Engineered, Built, Led, Developed.
- The description body is one paragraph. Highlights are a YAML list.
- Quote a YAML string that contains `: ` (`- "Built X: ..."`).
- No marketing adjectives. No `robust`, `seamless`, `cutting-edge`, `passionate`.
- `tags` are technologies and disciplines, not achievements.

LinkedIn text pasted in is raw material, not the final text. Rewrite it into the
house style and keep any number the existing entry already had unless the user says
it changed.

## Never overwrite what LinkedIn does not know

`tags` do not exist on LinkedIn. Metrics usually do not either. Change only what
the user actually told you changed and leave the rest alone. Losing a metric is a
real regression in a CV.

## Steps

1. Read the current values of every field you are about to touch, in all three
   languages. Quote them back to the user if anything is ambiguous.
2. Edit the facts in `shared/data/` and the prose in `shared/content/`.
3. Verify:
   ```
   make test
   make lint
   make format-check
   ```
   The client tests load every language from disk, check page titles stay within
   60 characters and descriptions within 120-160, and build the site.
4. Show the diff and say plainly what the assistant will now claim about Artur.

## After the edit

The content is baked into the Worker at build time, so the live assistant keeps the
old answers until the change reaches `main` and the `API` workflow redeploys the
Worker. Cached suggestion answers are keyed by the system prompt, so they refresh on
the next hourly cron run. Say so rather than letting the user check the live chat
and conclude that nothing happened.
