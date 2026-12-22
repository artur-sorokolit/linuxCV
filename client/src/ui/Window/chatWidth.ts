export const defaultChatWidth = 432;
export const minChatWidth = 340;
export const maxChatWidth = 960;

export const clampChatWidth = (width: number, room: number): number =>
  Math.max(minChatWidth, Math.min(Math.round(width), maxChatWidth, Math.floor(room)));

export const parseChatWidth = (stored: string | null): number => {
  const width = Number.parseInt(stored ?? '', 10);
  return Number.isFinite(width) ? clampChatWidth(width, maxChatWidth) : defaultChatWidth;
};
