import { describe, expect, it } from 'vitest';
import { applicationDraftSchema, type ApplicationFields } from './application';
import { filterApplications, type ApplicationFilter } from './applicationFilter';

const TODAY = '2026-12-27';
const THREAD = '19a1b2c3d4e5f607';

const row = (fields: Partial<ApplicationFields>) =>
  applicationDraftSchema.parse({ company: 'Acme', role: 'Engineer', ...fields });

const acme = row({ notes: 'Asked about Rust', threadIds: [THREAD], lastActivityOn: '2026-12-01' });
const globex = row({ company: 'Globex', status: 'Interview', source: 'LinkedIn' });
const initech = row({ company: 'Initech', role: 'Rust Developer', lastActivityOn: '2026-12-26' });

const companies = (filter: ApplicationFilter) =>
  filterApplications([acme, globex, initech], filter, TODAY).map(({ company }) => company);

describe('filterApplications', () => {
  it.each<[string, ApplicationFilter, string[]]>([
    ['returns everything without a filter', {}, ['Acme', 'Globex', 'Initech']],
    ['searches company, role and notes in any case', { search: 'rust' }, ['Acme', 'Initech']],
    ['ignores a blank search', { search: '  ' }, ['Acme', 'Globex', 'Initech']],
    ['finds rows by email thread', { threadIds: ['ffffffffffffffff', THREAD] }, ['Acme']],
    ['keeps the wanted statuses', { statuses: ['Interview', 'Offer'] }, ['Globex']],
    ['keeps the wanted source', { source: 'LinkedIn' }, ['Globex']],
    ['finds rows that went quiet', { minIdleDays: 21 }, ['Acme']],
    ['needs every condition to match', { search: 'rust', minIdleDays: 21 }, ['Acme']],
  ])('%s', (_case, filter, expected) => {
    expect(companies(filter)).toEqual(expected);
  });
});
