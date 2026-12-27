import { describe, expect, it } from 'vitest';
import { clampChatWidth, defaultChatWidth, parseChatWidth } from './chatWidth';

describe('clampChatWidth', () => {
  it('keeps a width that fits', () => {
    expect(clampChatWidth(600, 1400)).toBe(600);
  });

  it('never gets narrower than the terminal stays readable', () => {
    expect(clampChatWidth(100, 1400)).toBe(340);
  });

  it('never gets wider than the limit or the room on the screen', () => {
    expect(clampChatWidth(2000, 1900)).toBe(960);
    expect(clampChatWidth(2000, 700)).toBe(700);
  });

  it('rounds to whole pixels', () => {
    expect(clampChatWidth(500.6, 1400)).toBe(501);
  });
});

describe('parseChatWidth', () => {
  it('reads a saved width', () => {
    expect(parseChatWidth('620')).toBe(620);
  });

  it('starts from the design width when nothing valid is saved', () => {
    expect(parseChatWidth(null)).toBe(defaultChatWidth);
    expect(parseChatWidth('wide')).toBe(defaultChatWidth);
  });
});
