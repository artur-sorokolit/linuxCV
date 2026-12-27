import type {
  ConversationFilter,
  ConversationPage,
  ConversationSummary,
} from '../../ports/conversationLog';
import { formatTime } from '../formatDate';
import { Layout } from './Layout';
import { PageHead } from './PageHead';
import { Pill } from './Pill';
import { SessionsToolbar } from './SessionsToolbar';

const pageLink = (query: URLSearchParams, page: number) => {
  const params = new URLSearchParams(query);
  params.set('page', String(page));
  return `/sessions?${params}`;
};

const Outcome = ({ refusedTurns, failedTurns }: ConversationSummary) => (
  <>
    {refusedTurns > 0 && <Pill tone="warning">{`${refusedTurns} refused`}</Pill>}{' '}
    {failedTurns > 0 && <Pill tone="bad">{`${failedTurns} failed`}</Pill>}
  </>
);

const Visitor = ({ country, browser, os, isBot }: ConversationSummary) => (
  <span class="muted">{[country, browser, os, isBot && 'bot'].filter(Boolean).join(', ')}</span>
);

const Row = ({ conversation }: { conversation: ConversationSummary }) => (
  <tr>
    <td class="date">{formatTime(conversation.lastActivityAt)}</td>
    <td>
      <a class="lead" href={`/sessions/${conversation.id}`}>
        {conversation.firstQuestion ?? conversation.title ?? '(no questions)'}
      </a>
      {conversation.ownerNote && <div class="muted">{`Note: ${conversation.ownerNote}`}</div>}
    </td>
    <td class="number" data-label="Messages">
      {conversation.messageCount}
    </td>
    <td>
      <Outcome {...conversation} />
    </td>
    <td>
      <Visitor {...conversation} />
    </td>
    <td>{conversation.reviewedAt && <Pill tone="good">Reviewed</Pill>}</td>
  </tr>
);

interface SessionsPageProps {
  filter: ConversationFilter;
  query: URLSearchParams;
  page: number;
  result: ConversationPage;
}

export const SessionsPage = ({ filter, query, page, result }: SessionsPageProps) => (
  <Layout title="Chat sessions" section="sessions" bundle="sessions">
    <PageHead title="Chat sessions" />
    <SessionsToolbar filter={filter} total={result.total} />
    {result.conversations.length === 0 ? (
      <p class="card empty">No conversations found.</p>
    ) : (
      <div class="card table-card">
        <table class="stacking">
          <thead>
            <tr>
              <th>Last activity</th>
              <th>First question</th>
              <th class="number">Messages</th>
              <th>Problems</th>
              <th>Visitor</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {result.conversations.map((conversation) => (
              <Row conversation={conversation} />
            ))}
          </tbody>
        </table>
      </div>
    )}
    <div class="pager">
      {page > 0 && (
        <a class="button" href={pageLink(query, page - 1)}>
          Newer
        </a>
      )}
      {result.hasMore && (
        <a class="button" href={pageLink(query, page + 1)}>
          Older
        </a>
      )}
    </div>
  </Layout>
);
