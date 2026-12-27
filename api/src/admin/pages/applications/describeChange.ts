import type { ApplicationChange } from '../../../ports/applicationRepository';
import { FIELD_LABELS } from '../../../applications/fieldLabels';
import { formatDate } from '../../formatDate';

export interface ChangeLine {
  label: string;
  before: string;
  after: string;
}

const EMPTY = 'empty';

const LABELS = new Map<string, string>(Object.entries(FIELD_LABELS));

const DATE_FIELDS = ['appliedOn', 'lastActivityOn'];

const readable = (field: string, value: unknown): string => {
  const text = Array.isArray(value) ? value.join(', ') : String(value ?? '');
  if (text === '') {
    return EMPTY;
  }
  return DATE_FIELDS.includes(field) ? formatDate(text) : text;
};

export const describeChange = ({ before, after }: ApplicationChange): ChangeLine[] => {
  if (before === null) {
    return [];
  }
  const previous: Record<string, unknown> = { ...before };
  return Object.entries(after).map(([field, value]) => ({
    label: LABELS.get(field) ?? field,
    before: readable(field, previous[field]),
    after: readable(field, value),
  }));
};
