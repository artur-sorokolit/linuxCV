import { describe, expect, it } from 'vitest';
import { en } from '@/i18n/messages/en';
import { uk } from '@/i18n/messages/uk';
import { mentionedWindow } from './mentionedWindow';

describe('mentionedWindow', () => {
  it('finds the window an answer sends the visitor to', () => {
    expect(mentionedWindow('Open the "Experience" folder for more.', en.windowTitles)).toBe(
      'experience'
    );
  });

  it('prefers the window named first', () => {
    expect(mentionedWindow('See Projects, then Contact.', en.windowTitles)).toBe('projects');
  });

  it('reads the names in the language of the page', () => {
    expect(mentionedWindow('Відкрийте папку "Освіта".', uk.windowTitles)).toBe('education');
  });

  it('ignores the same word used in the middle of a sentence', () => {
    expect(mentionedWindow('I have experience with React.', en.windowTitles)).toBeUndefined();
  });
});
