# Admin panel design

Scope: the admin panel only (`api/admin-client/styles/`, `api/src/admin/pages/`). The public site has its own design in Figma.

## Direction

Two people open it for a minute a day to see where the job search stands and to correct a row. Calm, dense enough to scan, no decoration. It shares colours and typefaces with the public site, so it reads as part of it.

- Light and dark follow the system. Every colour is a `light-dark()` pair in `tokens.css`, never a literal in a component.
- One accent, indigo. It marks the primary action, the current page and focus.
- Other colours mean a status and nothing else.

## Type

- Inter for everything people read, including Ukrainian notes. Space Grotesk only for page and section titles.
- 26 page title, 20 to 26 key numbers, 18 section title, 14 text, 13 labels and meta.
- Hierarchy comes from weight and colour first, size second. Numbers use tabular figures.

## Space and depth

- 4px grid. 32px page gutter, 16px on a phone. 24px inside cards, 12 by 16 in table cells.
- Radius: 6 pills, 8 controls, 12 cards.
- Content sits on `.card`: one hairline ring and a soft shadow in light, the ring only in dark. No cards inside cards.
- Tables have horizontal hairlines only.
- Content starts at the same left edge on every page.

## Signature

The pipeline above the applications table: one bar per status, as wide as its share, with the count under it, closest to a job first. It is the summary and the filter at once.

## Patterns

- `PageHead`: title on the left, quiet links and one primary button on the right.
- `.button`: 36px high, 40px on touch. `primary` once per page, `quiet` for navigation, `small` inside rows.
- `.pill`: tinted background with text of the same hue. Statuses use `status-*`, outcomes use `tone-good`, `tone-warning`, `tone-bad`.
- `.toolbar`: search first, then selects, then toggles, a quiet "Clear" that shows only while a filter is on, and the count of what is found on the right. Filters live in the address, so a link or the Back button keeps them. The browser also remembers the last filters of each page until they are cleared, and an address with its own filters wins.
- `.toggle`: a checkbox that looks like a button, for on and off filters.
- `.fields` with `.field` for forms, labels above inputs, actions under them.
- `.stacking` tables turn into blocks on a phone. A cell whose value is unclear alone gets `data-label`.
- Dates read as "8 Dec", with the year only when it is not the current one, on a London clock (`formatDate.ts`).
- Text contrast is at least 4.5 to 1 in both themes.
