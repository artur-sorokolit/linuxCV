import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
} from '../../../applications/applicationOptions';
import type { ApplicationSummary } from '../../../applications/applicationSummary';
import { STALE_AFTER_DAYS } from '../../../applications/applicationOptions';

export const ApplicationsToolbar = ({ byStatus }: Pick<ApplicationSummary, 'byStatus'>) => (
  <form class="toolbar" id="filters" role="search">
    <input type="search" name="search" placeholder="Company, role, notes" aria-label="Search" />
    <fieldset>
      <legend>Status</legend>
      {APPLICATION_STATUSES.map((status) => (
        <label class="chip">
          <input type="checkbox" name="status" value={status} />
          {status} <span class="muted">{byStatus[status]}</span>
        </label>
      ))}
    </fieldset>
    <select name="source" aria-label="Source">
      <option value="">All sources</option>
      {APPLICATION_SOURCES.map((source) => (
        <option>{source}</option>
      ))}
    </select>
    <label class="chip">
      <input type="checkbox" name="quiet" value={String(STALE_AFTER_DAYS)} />
      Quiet for {STALE_AFTER_DAYS}+ days
    </label>
    <label class="chip">
      <input type="checkbox" id="show-thread-ids" />
      Thread IDs
    </label>
    <button type="reset" class="quiet-button">
      Clear
    </button>
    <output id="shown-count" class="muted" />
  </form>
);
