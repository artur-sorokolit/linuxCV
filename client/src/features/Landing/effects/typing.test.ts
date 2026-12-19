import { describe, expect, it } from 'vitest';
import { typingDelay, typingDuration, typingOffsets } from './typing';

describe('typing rhythm', () => {
  it('types a plain letter in 35 ms', () => {
    expect(typingDelay('a')).toBe(35);
  });

  it('pauses longer after a comma and longest after a full stop', () => {
    expect(typingDelay(',')).toBeGreaterThan(typingDelay('a'));
    expect(typingDelay('.')).toBeGreaterThan(typingDelay(','));
  });

  it('types the hero headline in about two seconds', () => {
    const duration = typingDuration('Artur, full-stack engineer. I build web products end to end.');
    expect(duration).toBeGreaterThan(2000);
    expect(duration).toBeLessThan(2500);
  });
});

describe('typing offsets', () => {
  it('starts each letter when the one before it has been typed', () => {
    expect(typingOffsets('a,b')).toEqual([0, 35, 35 + typingDelay(',')]);
  });

  it('ends where the typing duration ends', () => {
    const text = 'Hi. Ok';
    const offsets = typingOffsets(text);
    expect(offsets.at(-1)).toBe(typingDuration(text) - typingDelay('k'));
  });
});
