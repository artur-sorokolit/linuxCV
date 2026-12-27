import {
  ACTIVITY_PERIODS,
  ANSWER_PROBLEMS,
  VISITOR_KINDS,
  type ActivityPeriod,
  type AnswerProblem,
  type ConversationFilter,
  type VisitorKind,
} from '../../ports/conversationLog';

const VISITOR_LABELS: Record<VisitorKind, string> = { people: 'People', bots: 'Bots' };

const PROBLEM_LABELS: Record<AnswerProblem, string> = { refused: 'Refused', error: 'Failed' };

const PERIOD_LABELS: Record<ActivityPeriod, string> = {
  1: 'Last 24 hours',
  7: 'Last 7 days',
  30: 'Last 30 days',
};

interface SessionsToolbarProps {
  filter: ConversationFilter;
  total: number;
}

export const SessionsToolbar = ({ filter, total }: SessionsToolbarProps) => (
  <form id="session-filters" class="toolbar" role="search" autocomplete="off">
    <input
      type="search"
      name="search"
      value={filter.search}
      maxlength={200}
      placeholder="Questions, answers or notes"
      aria-label="Search"
    />
    <select name="visitors" aria-label="Visitors">
      <option value="">People and bots</option>
      {VISITOR_KINDS.map((kind) => (
        <option value={kind} selected={kind === filter.visitors}>
          {VISITOR_LABELS[kind]}
        </option>
      ))}
    </select>
    <select name="days" aria-label="Period">
      <option value="">Any time</option>
      {ACTIVITY_PERIODS.map((days) => (
        <option value={String(days)} selected={days === filter.days}>
          {PERIOD_LABELS[days]}
        </option>
      ))}
    </select>
    {ANSWER_PROBLEMS.map((problem) => (
      <label class="button toggle">
        <input
          class="visually-hidden"
          type="checkbox"
          name="answers"
          value={problem}
          checked={filter.answers.includes(problem)}
        />
        {PROBLEM_LABELS[problem]}
      </label>
    ))}
    <label class="button toggle">
      <input
        class="visually-hidden"
        type="checkbox"
        name="unreviewed"
        checked={filter.unreviewed}
      />
      Not reviewed
    </label>
    <a class="button quiet clear" href="/sessions">
      Clear
    </a>
    <output>{`${total} ${total === 1 ? 'conversation' : 'conversations'}`}</output>
  </form>
);
