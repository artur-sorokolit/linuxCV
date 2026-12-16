export interface HistoryContext {
  isMobile: boolean;
  currentPath: string;
  nextPath: string;
  previousTopStillVisible: boolean;
  currentEntryPushed: boolean;
}

export type HistoryUpdate = 'none' | 'push' | 'replace' | 'back';

const mobileUpdate = (context: HistoryContext): HistoryUpdate => {
  if (context.previousTopStillVisible) {
    return 'push';
  }
  return context.currentEntryPushed ? 'back' : 'replace';
};

export const decideHistoryUpdate = (context: HistoryContext): HistoryUpdate => {
  if (context.nextPath === context.currentPath) {
    return 'none';
  }
  return context.isMobile ? mobileUpdate(context) : 'replace';
};
