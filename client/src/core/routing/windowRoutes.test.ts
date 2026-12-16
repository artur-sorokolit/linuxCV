import { describe, expect, it } from 'vitest';
import { appConfigs } from '@/config/appConfig';
import { pathForWindow, routedWindowIds, windowIdForPath } from './windowRoutes';

describe('window routes', () => {
  it('gives every content window its own address', () => {
    expect(routedWindowIds.map(pathForWindow)).toEqual([
      '/about',
      '/experience',
      '/projects',
      '/education',
      '/tech',
      '/contact',
    ]);
  });

  it('routes only windows that exist on the desktop', () => {
    const appIds = appConfigs.map((config) => config.id);
    expect(routedWindowIds.every((id) => appIds.includes(id))).toBe(true);
  });

  it('finds the window behind an address, with or without a trailing slash', () => {
    expect(windowIdForPath('/experience')).toBe('experience');
    expect(windowIdForPath('/experience/')).toBe('experience');
  });

  it('finds no window for the desktop itself or an unknown address', () => {
    expect(windowIdForPath('/')).toBeUndefined();
    expect(windowIdForPath('/chat')).toBeUndefined();
    expect(windowIdForPath('/nope')).toBeUndefined();
  });
});
