import { TRACKER_RULES } from '../../applications/trackerRules';
import type { TrackerNote } from '../../ports/trackerNotes';
import { CLAUDE_PROMPT } from './claudePrompt';
import { CopyField } from './CopyField';
import { formatTime } from '../formatDate';
import { Layout } from './Layout';
import { PageHead } from './PageHead';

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
    <PageHead title="Connect Claude to the applications table" />
    <div class="card padded narrow">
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
          Press Connect and sign in with the same email you use for this panel. Claude acts under
          your name in the history.
        </li>
        <li>
          Start a chat, or create a project, with this prompt:
          <CopyField id="prompt" value={CLAUDE_PROMPT} rows={14} />
        </li>
      </ol>
    </div>
    <p class="page-about after-card">
      About once a month Claude asks to sign in again: open Settings, Connectors, pick this
      connector and press Connect.
    </p>
    <h2 class="section-title">Current notes</h2>
    <p class="page-about">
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
    <form class="card padded narrow" method="post" action="/claude/notes">
      <div class="field">
        <textarea name="content" rows={16} maxlength={20_000} aria-label="Current notes">
          {note?.content}
        </textarea>
      </div>
      <div class="form-actions">
        <button type="submit" class="button primary">
          Save
        </button>
        {note && (
          <span class="muted">
            Last changed {formatTime(note.createdAt)} by {note.author.email}
          </span>
        )}
      </div>
    </form>
    <details class="rules">
      <summary>Rules that Claude follows</summary>
      <p class="card padded narrow wrap">{TRACKER_RULES}</p>
    </details>
  </Layout>
);
