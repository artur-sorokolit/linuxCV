import { describe, expect, it } from 'vitest';
import { minimizeWindow, openWindow, startWindows } from '@/core/os/windowsState';
import { dockAction, dockStatus } from './dockItem';

const windows = openWindow(openWindow(startWindows(undefined, false), 'about'), 'projects');

describe('dock item', () => {
  it('shows which apps are closed, open and focused', () => {
    expect(dockStatus(windows, 'education')).toBe('closed');
    expect(dockStatus(windows, 'about')).toBe('open');
    expect(dockStatus(windows, 'projects')).toBe('focused');
  });

  it('keeps a hidden window marked as open', () => {
    expect(dockStatus(minimizeWindow(windows, 'projects'), 'projects')).toBe('open');
  });

  it('opens a closed app, brings an open one forward and hides the focused one', () => {
    expect(dockAction('closed')).toBe('open');
    expect(dockAction('open')).toBe('focus');
    expect(dockAction('focused')).toBe('minimize');
  });
});
