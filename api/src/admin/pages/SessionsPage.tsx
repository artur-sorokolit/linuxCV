import type {
  ConversationFilter,
  ConversationPage,
  ConversationSummary,
} from '../../ports/conversationLog';
import { formatTime } from '../formatDate';
import { Layout } from './Layout';
import { PageHead } from './PageHead';
import { Pill } from './Pill';

const FILTER_LABELS: Record<ConversationFilter, string> = {
  all: 'All',
  problems: 'Refused or failed',
  unreviewed: 'Not reviewed',
};

const pageLink = (filter: ConversationFilter, page: number) =>
  `/sessions?filter=${filter}&page=${page}`;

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
  page: number;
  result: ConversationPage;
}

export const SessionsPage = ({ filter, page, result }: SessionsPageProps) => (
  <Layout title="Chat sessions" section="sessions">
    <PageHead title="Chat sessions" />
    <div class="tabs">
      {Object.entries(FILTER_LABELS).map(([id, label]) => (
        <a href={`/sessions?filter=${id}`} aria-current={id === filter ? 'true' : undefined}>
          {label}
        </a>
      ))}
    </div>
    {result.conversations.length === 0 ? (
      <p class="card empty">No conversations here.</p>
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
        <a class="button" href={pageLink(filter, page - 1)}>
          Newer
        </a>
      )}
      {result.hasMore && (
        <a class="button" href={pageLink(filter, page + 1)}>
          Older
        </a>
      )}
    </div>
  </Layout>
);
