export const ADMIN_STYLES = `
:root { color-scheme: dark; --bg: #0f1424; --panel: #161d33; --line: #26304d; --text: #dfe5f5; --muted: #8b95b3; --accent: #7aa2ff; --ok: #4fd18b; --warn: #f0b45a; --bad: #ff6b81; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font: 14px/1.5 ui-monospace, 'JetBrains Mono', monospace; }
header { display: flex; gap: 24px; align-items: center; padding: 12px 24px; border-bottom: 1px solid var(--line); background: var(--panel); }
header strong { color: var(--accent); }
nav { display: flex; gap: 16px; }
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
label { display: grid; gap: 4px; }
label.inline { display: flex; gap: 8px; align-items: center; }
input, textarea, button { font: inherit; color: var(--text); background: var(--bg); border: 1px solid var(--line); border-radius: 4px; padding: 6px 8px; }
button { background: var(--accent); color: var(--bg); border: none; cursor: pointer; width: fit-content; }
.notice { padding: 8px 12px; border: 1px solid var(--ok); color: var(--ok); margin-bottom: 16px; }
.problems { padding: 8px 12px; border: 1px solid var(--bad); color: var(--bad); margin-bottom: 16px; }
.message { white-space: pre-wrap; overflow-wrap: anywhere; max-width: 520px; }
`;
