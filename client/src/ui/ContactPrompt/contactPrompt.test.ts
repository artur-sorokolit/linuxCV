import { describe, expect, it } from 'vitest';
import { canPlayChime, canShowPrompt, finishPrompt, isPromptFinished } from './contactPrompt';

const memoryStorage = () => {
  const stored = new Map<string, string>();
  return {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  };
};

describe('contact prompt', () => {
  it('appears for a visitor who has not reached the contact form', () => {
    expect(canShowPrompt({ isFinished: false, isContactOpen: false })).toBe(true);
  });

  it('stays away while the contact form is open or after it was handled', () => {
    expect(canShowPrompt({ isFinished: false, isContactOpen: true })).toBe(false);
    expect(canShowPrompt({ isFinished: true, isContactOpen: false })).toBe(false);
  });

  it('is handled once per browser session', () => {
    const storage = memoryStorage();
    expect(isPromptFinished(storage)).toBe(false);
    finishPrompt(storage);
    expect(isPromptFinished(storage)).toBe(true);
  });

  it('counts as handled when the browser blocks storage', () => {
    expect(isPromptFinished(null)).toBe(true);
    expect(() => finishPrompt(null)).not.toThrow();
  });
});

describe('chime', () => {
  const visitor = { hasInteracted: true, isMuted: false, prefersReducedMotion: false };

  it('plays only for a visitor who already used the page and did not mute it', () => {
    expect(canPlayChime(visitor)).toBe(true);
    expect(canPlayChime({ ...visitor, hasInteracted: false })).toBe(false);
    expect(canPlayChime({ ...visitor, isMuted: true })).toBe(false);
    expect(canPlayChime({ ...visitor, prefersReducedMotion: true })).toBe(false);
  });
});
