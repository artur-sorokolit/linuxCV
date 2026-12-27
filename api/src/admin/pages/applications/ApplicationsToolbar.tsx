import {
  APPLICATION_SOURCES,
  STALE_AFTER_DAYS,
  type ApplicationStatus,
} from '../../../applications/applicationOptions';
import type { ApplicationSummary } from '../../../applications/applicationSummary';
import { statusClass } from '../../../applications/statusClass';

const CLOSEST_TO_A_JOB_FIRST: readonly ApplicationStatus[] = [
  'Offer',
  'Interview',
  'In contact',
  'Applied',
  'No response',
  'Rejected',
  'Closed',
];

export const ApplicationsToolbar = ({ byStatus }: Pick<ApplicationSummary, 'byStatus'>) => (
  <form id="filters" role="search">
    <fieldset class="pipeline">
      <legend class="visually-hidden">Status</legend>
      {CLOSEST_TO_A_JOB_FIRST.map((status) => (
        <label class={`stage ${statusClass(status)}`}>
          <input class="visually-hidden" type="checkbox" name="status" value={status} />
          <span class="stage-bar" />
          <strong class="stage-count">{byStatus[status]}</strong>
          {status}
        </label>
      ))}
    </fieldset>
    <div class="toolbar">
      <input type="search" name="search" placeholder="Company, role or notes" aria-label="Search" />
      <select name="source" aria-label="Source">
        <option value="">All sources</option>
        {APPLICATION_SOURCES.map((source) => (
          <option>{source}</option>
        ))}
      </select>
      <label class="button toggle">
        <input
          class="visually-hidden"
          type="checkbox"
          name="quiet"
          value={String(STALE_AFTER_DAYS)}
        />
        Quiet for {STALE_AFTER_DAYS}+ days
      </label>
      <label class="button toggle">
        <input class="visually-hidden" type="checkbox" name="threads" id="show-thread-ids" />
        Thread IDs
      </label>
      <button type="reset" class="button quiet clear">
        Clear
      </button>
      <output id="shown-count" />
    </div>
  </form>
);
