export const ADMIN_STYLES = `
:root { color-scheme: dark; --bg: #0f1424; --panel: #161d33; --line: #26304d; --text: #dfe5f5; --muted: #8b95b3; --accent: #7aa2ff; --ok: #4fd18b; --warn: #f0b45a; --bad: #ff6b81; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 14px/1.5 ui-monospace, 'JetBrains Mono', monospace; }
header { display: flex; flex-wrap: wrap; gap: 8px 24px; align-items: center; padding: 12px 24px; border-bottom: 1px solid var(--line); background: var(--panel); }
header strong { color: var(--accent); }
nav { display: flex; flex-wrap: wrap; gap: 4px 16px; }
nav a { color: var(--muted); text-decoration: none; }
nav a[aria-current='page'] { color: var(--text); border-bottom: 2px solid var(--accent); }
main { padding: 24px; max-width: 1200px; }
a { color: var(--accent); }
h1 { font-size: 18px; margin: 0 0 16px; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; vertical-align: top; padding: 8px; border-bottom: 1px solid var(--line); }
th { color: var(--muted); font-weight: normal; }
.muted { color: var(--muted); }
.tag { display: inline-block; padding: 0 6px; border-radius: 4px; font-size: 12px; border: 1px solid currentColor; }
.ok { color: var(--ok); } .refused, .pending { color: var(--warn); } .error, .failed { color: var(--bad); }
.filters { display: flex; gap: 12px; margin-bottom: 16px; }
.filters a[aria-current='true'] { color: var(--text); font-weight: bold; }
.turn { padding: 12px 16px; margin-bottom: 8px; border-left: 3px solid var(--line); background: var(--panel); white-space: pre-wrap; overflow-wrap: anywhere; }
.turn.user { border-color: var(--accent); }
.turn.assistant.refused { border-color: var(--warn); } .turn.assistant.error { border-color: var(--bad); }
.meta { font-size: 12px; color: var(--muted); margin-bottom: 4px; white-space: normal; }
form.stack { display: grid; gap: 12px; max-width: 420px; }
form.wide-stack { max-width: 760px; }
label { display: grid; gap: 4px; }
label.inline { display: flex; gap: 8px; align-items: center; }
input, textarea, button { font: inherit; color: var(--text); background: var(--bg); border: 1px solid var(--line); border-radius: 4px; padding: 6px 8px; }
button { background: var(--accent); color: var(--bg); border: none; cursor: pointer; width: fit-content; }
.notice { padding: 8px 12px; border: 1px solid var(--ok); color: var(--ok); margin-bottom: 16px; }
.problems { padding: 8px 12px; border: 1px solid var(--bad); color: var(--bad); margin-bottom: 16px; }
.message { white-space: pre-wrap; overflow-wrap: anywhere; max-width: 520px; }
main.wide { max-width: none; }
h2 { font-size: 16px; margin: 32px 0 8px; }
select { font: inherit; color: var(--text); background: var(--bg); border: 1px solid var(--line); border-radius: 4px; padding: 6px 8px; }
summary { cursor: pointer; }
.quiet-button { background: none; color: var(--accent); border: 1px solid var(--line); padding: 2px 8px; }
.page-title { display: flex; flex-wrap: wrap; gap: 4px 16px; align-items: baseline; margin-bottom: 16px; }
.page-title h1 { margin: 0; }
.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 0 0 12px; }
.tiles div { padding: 12px 16px; border: 1px solid var(--line); border-radius: 6px; background: var(--panel); }
.tiles dt { color: var(--muted); font-size: 12px; }
.tiles dd { margin: 0; font-size: 24px; }
.tiles small { display: block; color: var(--muted); font-size: 12px; }
.breakdown, .new-application { margin-bottom: 12px; }
.breakdown-tables { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; overflow-x: auto; margin-top: 8px; }
.breakdown-tables table { width: auto; }
.number { text-align: right; font-variant-numeric: tabular-nums; }
.grid-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; align-items: end; padding: 16px 0; }
.grid-form input, .grid-form select { width: 100%; }
.grid-form input[type='checkbox'] { width: auto; }
.toolbar { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; margin-bottom: 12px; }
.toolbar fieldset { display: flex; flex-wrap: wrap; gap: 6px; border: 0; margin: 0; padding: 0; }
.toolbar legend { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.chip { display: inline-flex; gap: 6px; align-items: center; padding: 3px 10px; border: 1px solid var(--line); border-radius: 999px; cursor: pointer; }
.chip:has(:checked) { border-color: var(--accent); background: var(--panel); }
.chip:has(:focus-visible) { outline: 2px solid var(--accent); }
.chip input { accent-color: var(--accent); margin: 0; }
.status { display: inline-block; padding: 0 8px; border-radius: 4px; border: 1px solid currentColor; font-size: 12px; white-space: nowrap; }
.status-applied { color: #7aa2ff; } .status-in-contact { color: #4fd1c5; } .status-interview { color: #c69cff; }
.status-offer { color: var(--ok); } .status-rejected { color: var(--bad); } .status-no-response { color: var(--warn); } .status-closed { color: var(--muted); }
.repeated { display: block; color: var(--warn); }
.quiet { color: var(--warn); }
.change { margin: 0; padding: 0; list-style: none; }
.change del { color: var(--muted); }
.change ins { text-decoration: none; }
#toast { position: fixed; right: 16px; bottom: 16px; z-index: 10; display: flex; gap: 12px; align-items: center; max-width: calc(100vw - 32px); padding: 10px 14px; border: 1px solid var(--ok); border-radius: 6px; background: var(--panel); }
#toast.failed { border-color: var(--bad); }
#toast[hidden] { display: none; }
.steps { display: grid; gap: 16px; max-width: 760px; padding-left: 20px; }
.copy-field { display: flex; gap: 8px; align-items: flex-start; margin-top: 6px; }
.copy-field textarea { flex: 1; min-width: 0; }
.rules { max-width: 760px; white-space: pre-wrap; }

@media (max-width: 640px) {
  header, main { padding-left: 12px; padding-right: 12px; }
  .tiles { grid-template-columns: 1fr 1fr; }
}
`;
