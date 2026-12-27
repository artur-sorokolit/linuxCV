import { useCallback, useEffect, useRef, useState } from 'react';
import { useOS } from '@/core/os/OSContext';
import { isMuted } from '@/core/sound/soundPreference';
import {
  canPlayChime,
  canShowPrompt,
  finishPrompt,
  isPromptFinished,
  tabStorage,
} from './contactPrompt';

const appearAfterMs = 45_000;
const chimeUrl = '/sounds/notify.mp3';
const chimeVolume = 0.3;

const playChime = (chime: HTMLAudioElement) => {
  const isAllowed = canPlayChime({
    hasInteracted: navigator.userActivation?.hasBeenActive ?? false,
    isMuted: isMuted(),
    prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  });
  if (isAllowed) {
    chime.volume = chimeVolume;
    chime.play().catch(() => undefined);
  }
};

export const useContactPrompt = () => {
  const { windows } = useOS();
  const [hasAppeared, setAppeared] = useState(false);
  const [isDismissed, setDismissed] = useState(false);
  const isContactOpen = Boolean(windows.contact?.isOpen);
  const isContactOpenRef = useRef(isContactOpen);

  useEffect(() => {
    isContactOpenRef.current = isContactOpen;
  }, [isContactOpen]);

  useEffect(() => {
    if (isPromptFinished(tabStorage())) {
      return;
    }
    const chime = new Audio();
    chime.preload = 'auto';
    chime.src = chimeUrl;
    const timer = setTimeout(() => {
      const storage = tabStorage();
      const isAllowed = canShowPrompt({
        isFinished: isPromptFinished(storage),
        isContactOpen: isContactOpenRef.current,
      });
      if (isAllowed) {
        finishPrompt(storage);
        setAppeared(true);
        playChime(chime);
      }
    }, appearAfterMs);
    return () => clearTimeout(timer);
  }, []);

  const dismiss = useCallback(() => setDismissed(true), []);

  return { isShown: hasAppeared && !isDismissed && !isContactOpen, dismiss };
};
