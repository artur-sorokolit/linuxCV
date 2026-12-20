import type {
  ConversationFilter,
  ConversationPage,
  ConversationSummary,
} from '../../ports/conversationLog';
import { formatTime } from './formatTime';
import { Layout } from './Layout';

const FILTER_LABELS: Record<ConversationFilter, string> = {
  all: 'All',
  problems: 'Refused or failed',
  unreviewed: 'Not reviewed',
};

const pageLink = (filter: ConversationFilter, page: number) =>
  `/sessions?filter=${filter}&page=${page}`;

const Outcome = ({ refusedTurns, failedTurns }: ConversationSummary) => (
  <>
    {refusedTurns > 0 && <span class="tag refused">{`${refusedTurns} refused`}</span>}{' '}
    {failedTurns > 0 && <span class="tag error">{`${failedTurns} failed`}</span>}
  </>
);

const Visitor = ({ country, browser, os, isBot }: ConversationSummary) => (
  <span class="muted">
    {[country, browser, os].filter(Boolean).join(' · ')}
    {isBot && ' · bot'}
  </span>
);

const Row = ({ conversation }: { conversation: ConversationSummary }) => (
  <tr>
    <td class="muted">{formatTime(conversation.lastActivityAt)}</td>
    <td>
      <a href={`/sessions/${conversation.id}`}>
        {conversation.firstQuestion ?? conversation.title ?? '(no questions)'}
      </a>
      {conversation.ownerNote && <div class="muted">{`Note: ${conversation.ownerNote}`}</div>}
    </td>
    <td>{conversation.messageCount}</td>
    <td>
      <Outcome {...conversation} />
    </td>
    <td>
      <Visitor {...conversation} />
    </td>
    <td>{conversation.reviewedAt ? <span class="ok">✓</span> : ''}</td>
  </tr>
);

interface SessionsPageProps {
  filter: ConversationFilter;
  page: number;
  result: ConversationPage;
}

export const SessionsPage = ({ filter, page, result }: SessionsPageProps) => (
  <Layout title="Chat sessions" section="sessions">
    <h1>Chat sessions</h1>
    <div class="filters">
      {Object.entries(FILTER_LABELS).map(([id, label]) => (
        <a href={`/sessions?filter=${id}`} aria-current={id === filter ? 'true' : undefined}>
          {label}
        </a>
      ))}
    </div>
    {result.conversations.length === 0 ? (
      <p class="muted">No conversations here.</p>
    ) : (
      <table>
        <thead>
          <tr>
            <th>Last activity</th>
            <th>First question</th>
            <th>Messages</th>
            <th>Problems</th>
            <th>Visitor</th>
            <th>Reviewed</th>
          </tr>
        </thead>
        <tbody>
          {result.conversations.map((conversation) => (
            <Row conversation={conversation} />
          ))}
        </tbody>
      </table>
    )}
    <p class="filters">
      {page > 0 && <a href={pageLink(filter, page - 1)}>← Newer</a>}
      {result.hasMore && <a href={pageLink(filter, page + 1)}>Older →</a>}
    </p>
  </Layout>
);
