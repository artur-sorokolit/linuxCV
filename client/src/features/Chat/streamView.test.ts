import { describe, expect, it } from 'vitest';
import { isNearBottom, revealStep } from './streamView';

describe('revealStep', () => {
  it('shows one character at a time when the text is nearly caught up', () => {
    expect(revealStep(1)).toBe(1);
    expect(revealStep(0)).toBe(0);
  });

  it('speeds up when a burst of text is waiting so the view never falls behind', () => {
    expect(revealStep(16)).toBe(2);
    expect(revealStep(80)).toBe(10);
  });

  it('always advances at least one character while anything is pending', () => {
    expect(revealStep(3)).toBeGreaterThanOrEqual(1);
  });
});

describe('isNearBottom', () => {
  it('is true when the user is sitting at the end of the conversation', () => {
    expect(isNearBottom({ scrollHeight: 900, scrollTop: 500, clientHeight: 400 })).toBe(true);
  });

  it('is true when the user is a little above the end', () => {
    expect(isNearBottom({ scrollHeight: 900, scrollTop: 470, clientHeight: 400 })).toBe(true);
  });

  it('is false once the user scrolled up to read earlier messages', () => {
    expect(isNearBottom({ scrollHeight: 900, scrollTop: 100, clientHeight: 400 })).toBe(false);
  });
});
