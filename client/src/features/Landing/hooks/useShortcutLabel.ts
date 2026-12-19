import { useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => undefined;

const platformLabel = () => (/Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K');

const prerenderLabel = () => 'Ctrl K';

export const useShortcutLabel = (): string =>
  useSyncExternalStore(subscribeToNothing, platformLabel, prerenderLabel);
