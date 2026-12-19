import { describe, expect, it } from 'vitest';
import type { WindowState } from '@/core/os/OSProvider';
import { pathForTopWindow } from './topWindowPath';

const windowState = (id: string, zIndex: number, overrides: Partial<WindowState> = {}) => ({
  [id]: {
    id,
    title: id,
    isOpen: true,
    isMinimized: false,
    isMaximized: false,
    zIndex,
    ...overrides,
  },
});

describe('pathForTopWindow', () => {
  it('points at the desktop when no window is open', () => {
    expect(pathForTopWindow({})).toBe('/desktop');
  });

  it('points at the open window that sits on top', () => {
    expect(pathForTopWindow({ ...windowState('about', 31), ...windowState('projects', 33) })).toBe(
      '/projects'
    );
  });

  it('skips closed and minimized windows', () => {
    const windows = {
      ...windowState('about', 31),
      ...windowState('projects', 33, { isOpen: false }),
      ...windowState('tech', 34, { isMinimized: true }),
    };
    expect(pathForTopWindow(windows)).toBe('/about');
  });

  it('skips windows that have no address of their own, like a project detail', () => {
    const windows = { ...windowState('experience', 31), ...windowState('project-graintrack', 32) };
    expect(pathForTopWindow(windows)).toBe('/experience');
  });

  it('keeps the language of the page in the address', () => {
    expect(pathForTopWindow(windowState('about', 31), 'uk')).toBe('/uk/about');
    expect(pathForTopWindow({}, 'ru')).toBe('/ru/desktop');
  });
});
