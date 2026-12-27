import { describe, expect, it } from 'vitest';
import { formatDate, formatMonth, formatTime } from './formatDate';

const now = new Date('2026-12-27T12:00:00Z');

describe('dates for people', () => {
  it('names the day and month of this year', () => {
    expect(formatDate('2026-12-08', now)).toBe('8 Dec');
  });

  it('adds the year when it is not the current one', () => {
    expect(formatDate('2025-12-08', now)).toBe('8 Dec 2025');
  });

  it('shows the time on a London clock', () => {
    expect(formatTime('2026-07-01T23:30:00.000Z', now)).toBe('2 Jul, 00:30');
    expect(formatTime('2025-12-08T09:05:00.000Z', now)).toBe('8 Dec 2025, 09:05');
  });

  it('names a month', () => {
    expect(formatMonth('2026-11')).toBe('Nov 2026');
  });
});
