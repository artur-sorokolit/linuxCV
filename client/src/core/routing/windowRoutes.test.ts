import { describe, expect, it } from 'vitest';
import { appConfigs } from '@/config/appConfig';
import {
  homePath,
  localeForPath,
  pathForWindow,
  routedWindowIds,
  windowIdForPath,
} from './windowRoutes';

describe('window routes', () => {
  it('gives every content window its own address', () => {
    expect(routedWindowIds.map((id) => pathForWindow(id))).toEqual([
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

  it('keeps English at the root and puts other languages under their own prefix', () => {
    expect(pathForWindow('about', 'en')).toBe('/about');
    expect(pathForWindow('about', 'uk')).toBe('/uk/about');
    expect(pathForWindow('tech', 'ru')).toBe('/ru/tech');
  });

  it('gives each language its own desktop address', () => {
    expect(homePath('en')).toBe('/');
    expect(homePath('uk')).toBe('/uk/');
    expect(homePath('ru')).toBe('/ru/');
  });

  it('reads the language from the address', () => {
    expect(localeForPath('/')).toBe('en');
    expect(localeForPath('/about')).toBe('en');
    expect(localeForPath('/uk/')).toBe('uk');
    expect(localeForPath('/uk')).toBe('uk');
    expect(localeForPath('/ru/projects')).toBe('ru');
    expect(localeForPath('/ukraine')).toBe('en');
  });

  it('finds the window behind a translated address', () => {
    expect(windowIdForPath('/uk/experience')).toBe('experience');
    expect(windowIdForPath('/ru/contact/')).toBe('contact');
    expect(windowIdForPath('/uk/')).toBeUndefined();
  });
});
