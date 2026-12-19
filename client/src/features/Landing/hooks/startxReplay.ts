const startxSeenKey = 'startx-seen';

export const replayStartx = () => {
  try {
    sessionStorage.removeItem(startxSeenKey);
  } catch {
    return;
  }
};
