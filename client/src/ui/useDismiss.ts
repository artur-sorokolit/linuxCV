import { useEffect, type RefObject } from 'react';

export const useDismiss = (
  containerRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
  dismiss: () => void
) => {
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const dismissOnOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        dismiss();
      }
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismiss();
      }
    };
    document.addEventListener('pointerdown', dismissOnOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissOnOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [containerRef, isOpen, dismiss]);
};
