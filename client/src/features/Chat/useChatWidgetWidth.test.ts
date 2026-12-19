import { describe, expect, it } from 'vitest';
import { DEFAULT_CHAT_WIDTH, baseChatWidth } from './useChatWidgetWidth';

describe('baseChatWidth', () => {
  it('starts at around 580px on a full desktop screen', () => {
    expect(DEFAULT_CHAT_WIDTH).toBe(580);
    expect(baseChatWidth(1440)).toBe(580);
  });

  it('keeps the full base width on common laptop screens', () => {
    expect(baseChatWidth(1280)).toBe(580);
    expect(baseChatWidth(1024)).toBe(580);
  });

  it('shrinks with the viewport once the screen gets narrower', () => {
    expect(baseChatWidth(900)).toBe(540);
    expect(baseChatWidth(800)).toBe(480);
    expect(baseChatWidth(768)).toBe(460);
  });
});
