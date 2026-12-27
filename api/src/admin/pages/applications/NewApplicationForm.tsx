import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
} from '../../../applications/applicationOptions';

export interface NewApplicationFormProps {
  today: string;
  values?: Record<string, string>;
  problems?: string[];
}

export const NewApplicationForm = ({
  today,
  values = {},
  problems = [],
}: NewApplicationFormProps) => (
  <details class="new-application" open={problems.length > 0}>
    <summary>Add an application</summary>
    {problems.length > 0 && (
      <ul class="problems">
        {problems.map((problem) => (
          <li>{problem}</li>
        ))}
      </ul>
    )}
    <form class="grid-form" method="post" action="/applications">
      <label>
        Company
        <input name="company" value={values.company} maxlength={120} required />
      </label>
      <label>
        Role
        <input name="role" value={values.role} maxlength={200} required />
      </label>
      <label>
        Status
        <select name="status">
          {APPLICATION_STATUSES.map((status) => (
            <option selected={status === values.status}>{status}</option>
          ))}
        </select>
      </label>
      <label>
        Applied
        <input type="date" name="appliedOn" value={values.appliedOn ?? today} />
      </label>
      <label>
        Source
        <select name="source">
          <option value="">None</option>
          {APPLICATION_SOURCES.map((source) => (
            <option selected={source === values.source}>{source}</option>
          ))}
        </select>
      </label>
      <label>
        Next step
        <input name="nextStep" value={values.nextStep} maxlength={500} />
      </label>
      <label>
        Gmail link
        <input type="url" name="gmailUrl" value={values.gmailUrl} />
      </label>
      <label>
        Notes
        <input name="notes" value={values.notes} maxlength={2000} />
      </label>
      <label class="inline">
        <input type="checkbox" name="allowDuplicate" />
        Separate vacancy, add it even if it looks like a repeat
      </label>
      <button type="submit">Add</button>
    </form>
  </details>
);
