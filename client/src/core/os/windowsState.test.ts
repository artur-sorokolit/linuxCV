import { describe, expect, it } from 'vitest';
import {
  closeWindow,
  focusWindow,
  minimizeWindow,
  openWindow,
  startWindows,
  toggleMaximize,
  topWindowId,
} from './windowsState';

const desktop = startWindows(undefined, false);

describe('windows on start', () => {
  it('greets the visitor with the terminal', () => {
    expect(topWindowId(desktop)).toBe('chat');
  });

  it('puts the window from the address above the terminal', () => {
    const windows = startWindows('about', false);
    expect(windows.chat.isOpen).toBe(true);
    expect(topWindowId(windows)).toBe('about');
  });

  it('keeps the phone screen free of the terminal', () => {
    expect(startWindows(undefined, true)).toEqual({});
    expect(topWindowId(startWindows('about', true))).toBe('about');
  });
});

describe('window actions', () => {
  it('opens every new window on top', () => {
    const windows = openWindow(openWindow(desktop, 'about'), 'projects');
    expect(topWindowId(windows)).toBe('projects');
    expect(topWindowId(openWindow(windows, 'about'))).toBe('about');
  });

  it('remembers what an opened window should show and forgets it on a plain open', () => {
    const windows = openWindow(desktop, 'projects', 'graintrack');
    expect(windows.projects.view).toBe('graintrack');
    expect(openWindow(windows, 'projects').projects.view).toBeUndefined();
  });

  it('hands the focus to the next window when the top one closes or hides', () => {
    const windows = openWindow(openWindow(desktop, 'about'), 'projects');
    expect(topWindowId(closeWindow(windows, 'projects'))).toBe('about');
    expect(topWindowId(minimizeWindow(windows, 'projects'))).toBe('about');
  });

  it('has no focused window once everything is closed', () => {
    expect(topWindowId(closeWindow(desktop, 'chat'))).toBeNull();
  });

  it('brings a hidden window back with its content untouched', () => {
    const hidden = minimizeWindow(openWindow(desktop, 'projects', 'realis'), 'projects');
    const restored = focusWindow(hidden, 'projects');
    expect(topWindowId(restored)).toBe('projects');
    expect(restored.projects.view).toBe('realis');
  });

  it('maximizes and restores', () => {
    const maximized = toggleMaximize(desktop, 'chat');
    expect(maximized.chat.isMaximized).toBe(true);
    expect(toggleMaximize(maximized, 'chat').chat.isMaximized).toBe(false);
  });

  it('keeps a maximized window maximized while it moves to another view', () => {
    const maximized = toggleMaximize(openWindow(desktop, 'projects'), 'projects');
    expect(openWindow(maximized, 'projects', 'realis').projects.isMaximized).toBe(true);
    const reopened = openWindow(closeWindow(maximized, 'projects'), 'projects');
    expect(reopened.projects.isMaximized).toBe(false);
  });

  it('ignores windows that were never opened', () => {
    expect(closeWindow(desktop, 'about')).toBe(desktop);
    expect(focusWindow(desktop, 'about')).toBe(desktop);
    expect(minimizeWindow(desktop, 'about')).toBe(desktop);
    expect(toggleMaximize(desktop, 'about')).toBe(desktop);
  });

  it('does not reorder windows when the top one is clicked again', () => {
    expect(focusWindow(desktop, 'chat')).toBe(desktop);
  });
});
