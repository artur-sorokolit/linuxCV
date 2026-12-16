import { describe, expect, it } from 'vitest';
import { decideHistoryUpdate, type HistoryContext } from './historyUpdate';

const context = (overrides: Partial<HistoryContext>): HistoryContext => ({
  isMobile: false,
  currentPath: '/',
  nextPath: '/about',
  previousTopStillVisible: true,
  currentEntryPushed: false,
  ...overrides,
});

describe('decideHistoryUpdate', () => {
  it('leaves history alone when the address already matches', () => {
    expect(decideHistoryUpdate(context({ currentPath: '/about' }))).toBe('none');
  });

  it('only rewrites the address on desktop so Back leaves the site', () => {
    expect(decideHistoryUpdate(context({}))).toBe('replace');
    expect(decideHistoryUpdate(context({ previousTopStillVisible: false }))).toBe('replace');
  });

  it('adds a history entry when a window opens on mobile so Back can close it', () => {
    expect(decideHistoryUpdate(context({ isMobile: true }))).toBe('push');
  });

  it('steps back through history when a pushed window closes on mobile', () => {
    expect(
      decideHistoryUpdate(
        context({
          isMobile: true,
          currentPath: '/about',
          nextPath: '/',
          previousTopStillVisible: false,
          currentEntryPushed: true,
        })
      )
    ).toBe('back');
  });

  it('rewrites the address when a deep-linked window closes on mobile', () => {
    expect(
      decideHistoryUpdate(
        context({
          isMobile: true,
          currentPath: '/about',
          nextPath: '/',
          previousTopStillVisible: false,
        })
      )
    ).toBe('replace');
  });
});
