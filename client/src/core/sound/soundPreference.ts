import { useSyncExternalStore } from 'react';

const mutedKey = 'linuxcv:muted';

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const isMuted = (): boolean => {
  try {
    return localStorage.getItem(mutedKey) === '1';
  } catch {
    return false;
  }
};

const setMuted = (muted: boolean) => {
  try {
    localStorage.setItem(mutedKey, muted ? '1' : '0');
  } catch {
    return;
  } finally {
    listeners.forEach((listener) => listener());
  }
};

export const useMuted = () => {
  const muted = useSyncExternalStore(subscribe, isMuted, () => false);
  return { muted, toggleMuted: () => setMuted(!muted) };
};
