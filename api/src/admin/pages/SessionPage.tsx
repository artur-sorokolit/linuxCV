import type { Conversation, LoggedMessage } from '../../ports/conversationLog';
import { formatTime } from './formatTime';
import { Layout } from './Layout';

const AnswerMeta = ({ status, modelUsed, latencyMs, error }: LoggedMessage) => (
  <>
    <span class={`tag ${status ?? ''}`}>{status}</span> {modelUsed}
    {latencyMs !== null && ` · ${(latencyMs / 1000).toFixed(1)} s`}
    {error && <span class="error">{` · ${error}`}</span>}
  </>
);

const Turn = ({ message }: { message: LoggedMessage }) => (
  <div class={`turn ${message.role} ${message.status ?? ''}`}>
    <div class="meta">
      {message.role === 'user' ? 'Visitor' : 'Assistant'} · {formatTime(message.createdAt)}
      {message.role === 'assistant' && (
        <>
          {' · '}
          <AnswerMeta {...message} />
        </>
      )}
    </div>
    {message.content}
  </div>
);

const ReviewForm = ({ conversation }: { conversation: Conversation }) => (
  <form class="stack" method="post" action={`/sessions/${conversation.id}/review`}>
    <label class="inline">
      <input type="checkbox" name="reviewed" checked={conversation.reviewedAt !== null} />
      Reviewed
    </label>
    <label>
      Note
      <textarea name="note" rows={3} maxlength={2000}>
        {conversation.ownerNote ?? ''}
      </textarea>
    </label>
    <button type="submit">Save</button>
  </form>
);

export const SessionPage = ({ conversation }: { conversation: Conversation }) => (
  <Layout title={conversation.title ?? 'Conversation'} section="sessions">
    <p>
      <a href="/sessions">← All sessions</a>
    </p>
    <h1>{conversation.title ?? 'Conversation'}</h1>
    <p class="muted">
      {`Started ${formatTime(conversation.createdAt)} · ${conversation.messageCount} messages · `}
      {[conversation.country, conversation.browser, conversation.os].filter(Boolean).join(' · ')}
      {conversation.isBot && ' · bot'}
    </p>
    {conversation.messages.map((message) => (
      <Turn message={message} />
    ))}
    <h1>Review</h1>
    <ReviewForm conversation={conversation} />
  </Layout>
);
