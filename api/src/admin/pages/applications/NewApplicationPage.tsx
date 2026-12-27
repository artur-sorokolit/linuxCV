import {
  APPLICATION_SOURCES,
  APPLICATION_STATUSES,
  FIELD_LIMITS,
} from '../../../applications/applicationOptions';
import { FIELD_LABELS } from '../../../applications/fieldLabels';
import { Layout } from '../Layout';
import { BackToTable } from './BackToTable';

interface NewApplicationPageProps {
  today: string;
  values?: Record<string, string>;
  problems?: string[];
}

export const NewApplicationPage = ({
  today,
  values = {},
  problems = [],
}: NewApplicationPageProps) => (
  <Layout title="New application" section="applications">
    <BackToTable title="New application" />
    {problems.length > 0 && (
      <ul class="problems">
        {problems.map((problem) => (
          <li>{problem}</li>
        ))}
      </ul>
    )}
    <form class="card padded narrow" method="post" action="/applications">
      <div class="fields">
        <label class="field">
          {FIELD_LABELS.company}
          <input
            name="company"
            value={values.company}
            maxlength={FIELD_LIMITS.company}
            required
            autofocus
          />
        </label>
        <label class="field">
          {FIELD_LABELS.role}
          <input name="role" value={values.role} maxlength={FIELD_LIMITS.role} required />
        </label>
        <label class="field">
          {FIELD_LABELS.status}
          <select name="status">
            {APPLICATION_STATUSES.map((status) => (
              <option selected={status === values.status}>{status}</option>
            ))}
          </select>
        </label>
        <label class="field">
          {FIELD_LABELS.appliedOn}
          <input type="date" name="appliedOn" value={values.appliedOn ?? today} />
        </label>
        <label class="field">
          {FIELD_LABELS.source}
          <select name="source">
            <option value="">None</option>
            {APPLICATION_SOURCES.map((source) => (
              <option selected={source === values.source}>{source}</option>
            ))}
          </select>
        </label>
        <label class="field">
          Gmail link
          <input type="url" name="gmailUrl" value={values.gmailUrl} />
        </label>
        <label class="field whole-row">
          {FIELD_LABELS.nextStep}
          <input name="nextStep" value={values.nextStep} maxlength={FIELD_LIMITS.nextStep} />
        </label>
        <label class="field whole-row">
          {FIELD_LABELS.notes}
          <textarea name="notes" rows={4} maxlength={FIELD_LIMITS.notes}>
            {values.notes}
          </textarea>
        </label>
        <label class="check whole-row">
          <input type="checkbox" name="allowDuplicate" />
          Separate vacancy, add it even if it looks like a repeat
        </label>
      </div>
      <div class="form-actions">
        <button type="submit" class="button primary">
          Add application
        </button>
        <a class="button quiet" href="/applications">
          Cancel
        </a>
      </div>
    </form>
  </Layout>
);
