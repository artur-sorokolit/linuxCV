import { describe, expect, it } from 'vitest';
import { idleDays, todayAtHome } from './idleDays';

describe('idleDays', () => {
  it.each([
    ['the same day', '2026-12-27', 0],
    ['yesterday', '2026-12-26', 1],
    ['three weeks ago', '2026-12-06', 21],
    ['before the clocks changed', '2026-10-20', 68],
  ])('counts whole days since the last activity: %s', (_case, lastActivityOn, expected) => {
    expect(idleDays(lastActivityOn, '2026-12-27')).toBe(expected);
  });

  it('is unknown when nothing has happened yet', () => {
    expect(idleDays(null, '2026-12-27')).toBeNull();
  });
});

describe('todayAtHome', () => {
  it('follows the London calendar, not UTC', () => {
    expect(todayAtHome(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-02');
  });
});
