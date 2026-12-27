import { TRACKER_RULES } from '../../applications/trackerRules';
import type { TrackerNote } from '../../ports/trackerNotes';
import { CLAUDE_PROMPT } from './claudePrompt';
import { CopyField } from './CopyField';
import { formatTime } from './formatTime';
import { Layout } from './Layout';

interface ClaudePageProps {
  connectorUrl: string;
  note?: TrackerNote;
  saved?: boolean;
  problems?: string[];
}

export const ClaudePage = ({
  connectorUrl,
  note,
  saved = false,
  problems = [],
}: ClaudePageProps) => (
  <Layout title="Claude" section="claude" bundle="claude">
    <h1>Connect Claude to the applications table</h1>
    <ol class="steps">
      <li>
        Open claude.ai in a browser, then Settings, Connectors, Add custom connector.
        <div class="muted">Do it once. The phone and desktop apps pick the connector up.</div>
      </li>
      <li>
        Name it Job applications and paste this address:
        <CopyField id="connector-url" value={connectorUrl} />
      </li>
      <li>
        Press Connect and sign in with the same email you use for this panel. Claude acts under your
        name in the history.
      </li>
      <li>
        Start a chat, or create a project, with this prompt:
        <CopyField id="prompt" value={CLAUDE_PROMPT} rows={14} />
      </li>
    </ol>
    <p class="muted">
      About once a month Claude asks to sign in again: open Settings, Connectors, pick this
      connector and press Connect.
    </p>
    <h2>Current notes</h2>
    <p class="muted">
      Claude reads them before every task: open conversations, follow-ups, what to watch for. Claude
      can update them too.
    </p>
    {saved && <p class="notice">Saved. Claude reads the new text from the next task.</p>}
    {problems.length > 0 && (
      <ul class="problems">
        {problems.map((problem) => (
          <li>{problem}</li>
        ))}
      </ul>
    )}
    <form class="stack wide-stack" method="post" action="/claude/notes">
      <textarea name="content" rows={16} maxlength={20_000} aria-label="Current notes">
        {note?.content}
      </textarea>
      {note && (
        <span class="muted">
          Last changed {formatTime(note.createdAt)} by {note.author.email}
        </span>
      )}
      <button type="submit">Save</button>
    </form>
    <details>
      <summary>Rules that Claude follows</summary>
      <pre class="rules">{TRACKER_RULES}</pre>
    </details>
  </Layout>
);
