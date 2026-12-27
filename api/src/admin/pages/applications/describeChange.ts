import type { ApplicationChange } from '../../../ports/applicationRepository';
import { FIELD_LABELS } from '../../../applications/fieldLabels';

export interface ChangeLine {
  label: string;
  before: string;
  after: string;
}

const EMPTY = 'empty';

const LABELS = new Map<string, string>(Object.entries(FIELD_LABELS));

const readable = (value: unknown): string => {
  const text = Array.isArray(value) ? value.join(', ') : String(value ?? '');
  return text || EMPTY;
};

export const describeChange = ({ before, after }: ApplicationChange): ChangeLine[] => {
  if (before === null) {
    return [];
  }
  const previous: Record<string, unknown> = { ...before };
  return Object.entries(after).map(([field, value]) => ({
    label: LABELS.get(field) ?? field,
    before: readable(previous[field]),
    after: readable(value),
  }));
};
