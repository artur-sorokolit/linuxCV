import type { TurnStatus } from '../../chat/chatTypes';
import type { Conversation, LoggedMessage } from '../../ports/conversationLog';
import { formatTime } from '../formatDate';
import { Layout } from './Layout';
import { PageHead } from './PageHead';
import { Pill, type PillTone } from './Pill';

const ANSWER_TONES: Record<TurnStatus, PillTone> = {
  ok: 'good',
  refused: 'warning',
  error: 'bad',
};

const AnswerMeta = ({ status, modelUsed, latencyMs, error }: LoggedMessage) => (
  <>
    {status && <Pill tone={ANSWER_TONES[status]}>{status}</Pill>}
    {modelUsed && <span>{modelUsed}</span>}
    {latencyMs !== null && <span>{`${(latencyMs / 1000).toFixed(1)} s`}</span>}
    {error && <span class="trouble">{error}</span>}
  </>
);

const Turn = ({ message }: { message: LoggedMessage }) => (
  <article class={`turn ${message.role}`}>
    <div class="turn-meta">
      <span class="turn-author">{message.role === 'user' ? 'Visitor' : 'Assistant'}</span>
      <span>{formatTime(message.createdAt)}</span>
      {message.role === 'assistant' && <AnswerMeta {...message} />}
    </div>
    <div class="wrap">{message.content}</div>
  </article>
);

const ReviewForm = ({ conversation }: { conversation: Conversation }) => (
  <form class="card padded review" method="post" action={`/sessions/${conversation.id}/review`}>
    <h2>Review</h2>
    <div class="fields single">
      <label class="check">
        <input type="checkbox" name="reviewed" checked={conversation.reviewedAt !== null} />
        Reviewed
      </label>
      <label class="field">
        Note
        <textarea name="note" rows={4} maxlength={2000}>
          {conversation.ownerNote ?? ''}
        </textarea>
      </label>
    </div>
    <div class="form-actions">
      <button type="submit" class="button primary">
        Save
      </button>
    </div>
  </form>
);

const visitorOf = ({ country, browser, os, isBot }: Conversation): string =>
  [country, browser, os, isBot && 'bot'].filter(Boolean).join(', ');

export const SessionPage = ({ conversation }: { conversation: Conversation }) => (
  <Layout title={conversation.title ?? 'Conversation'} section="sessions">
    <PageHead title={conversation.title ?? 'Conversation'}>
      <a class="button quiet" href="/sessions">
        All sessions
      </a>
    </PageHead>
    <p class="page-about">
      {`Started ${formatTime(conversation.createdAt)}, ${conversation.messageCount} messages. ${visitorOf(conversation)}`}
    </p>
    <div class="conversation">
      <div class="turns">
        {conversation.messages.map((message) => (
          <Turn message={message} />
        ))}
      </div>
      <ReviewForm conversation={conversation} />
    </div>
  </Layout>
);
