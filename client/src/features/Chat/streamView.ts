const CATCH_UP_FRAMES = 8;
const STICK_THRESHOLD_PX = 80;

export const revealStep = (pending: number): number =>
  pending <= 0 ? 0 : Math.max(1, Math.ceil(pending / CATCH_UP_FRAMES));

export const isNearBottom = (
  metrics: Pick<HTMLElement, 'scrollHeight' | 'scrollTop' | 'clientHeight'>,
  threshold = STICK_THRESHOLD_PX
): boolean => metrics.scrollHeight - metrics.scrollTop - metrics.clientHeight <= threshold;
