import { describe, expect, it } from 'vitest';
import { SavedFilters } from './savedFilters';

const browserStorage = () => {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
};

const FILTERS = 'status=Offer&status=Interview&search=C%2B%2B+%D1%80%D0%BE%D0%BB%D1%8C';

describe('saved filters', () => {
  it('come back on the next visit to a bare address', () => {
    const storage = browserStorage();
    new SavedFilters(storage, '/applications').save(new URLSearchParams(FILTERS));

    const restored = new SavedFilters(storage, '/applications').restore('');

    expect([...restored]).toEqual([...new URLSearchParams(FILTERS)]);
  });

  it('give way to filters in the address', () => {
    const filters = new SavedFilters(browserStorage(), '/applications');
    filters.save(new URLSearchParams(FILTERS));

    expect(filters.restore('?source=LinkedIn').toString()).toBe('source=LinkedIn');
  });

  it('stay cleared', () => {
    const filters = new SavedFilters(browserStorage(), '/applications');
    filters.save(new URLSearchParams(FILTERS));
    filters.save(new URLSearchParams());

    expect(filters.restore('').toString()).toBe('');
  });

  it('belong to one page', () => {
    const storage = browserStorage();
    new SavedFilters(storage, '/applications').save(new URLSearchParams(FILTERS));

    expect(new SavedFilters(storage, '/sessions').restore('').toString()).toBe('');
  });
});
