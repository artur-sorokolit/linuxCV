const finishedKey = 'linuxcv:contact-prompt-finished';

type PromptStorage = Pick<Storage, 'getItem' | 'setItem'>;

type PromptSituation = { isFinished: boolean; isContactOpen: boolean };

type ChimeSituation = {
  hasInteracted: boolean;
  isMuted: boolean;
  prefersReducedMotion: boolean;
};

export const tabStorage = (): PromptStorage | null => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

export const isPromptFinished = (storage: PromptStorage | null): boolean =>
  storage === null || storage.getItem(finishedKey) === '1';

export const finishPrompt = (storage: PromptStorage | null): void => {
  try {
    storage?.setItem(finishedKey, '1');
  } catch {
    return;
  }
};

export const canShowPrompt = ({ isFinished, isContactOpen }: PromptSituation): boolean =>
  !isFinished && !isContactOpen;

export const canPlayChime = ({
  hasInteracted,
  isMuted,
  prefersReducedMotion,
}: ChimeSituation): boolean => hasInteracted && !isMuted && !prefersReducedMotion;
