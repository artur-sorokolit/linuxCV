import { describe, expect, it } from 'vitest';
import { filterFromParams, matchesFilter, type FilterableRow } from './rowFilter';

const row: FilterableRow = {
  company: 'Acme',
  role: 'Rust Developer',
  nextStep: null,
  notes: 'Remote',
  status: 'Applied',
  source: 'LinkedIn',
  idleDays: 21,
};

const matches = (query: string, values: Partial<FilterableRow> = {}) =>
  matchesFilter({ ...row, ...values }, filterFromParams(new URLSearchParams(query)));

describe('row filter', () => {
  it.each([
    ['', true],
    ['search=%20RUST%20', true],
    ['search=python', false],
    ['status=Applied&status=Offer', true],
    ['status=Offer', false],
    ['source=LinkedIn', true],
    ['source=Agency', false],
    ['quiet=21', true],
    ['quiet=22', false],
    ['search=acme&status=Offer', false],
  ])('for "%s" shows the row: %s', (query, shown) => {
    expect(matches(query)).toBe(shown);
  });

  it('does not call a row without any activity quiet', () => {
    expect(matches('quiet=21', { idleDays: null })).toBe(false);
  });
});
