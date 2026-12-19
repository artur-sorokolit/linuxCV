import { describe, expect, it } from 'vitest';
import type { LandingContent } from '@shared/data/landing';
import { describeTopic } from './chatTopic';

const chat: LandingContent['chat'] = {
  title: '✦ Ask',
  clear: 'clear',
  clearLabel: 'Clear',
  close: 'esc ×',
  closeLabel: 'Close',
  askLabel: 'Ask AI',
  assistantName: 'artur-ai',
  from: 'from',
  fromPanel: 'from panel',
  followUp: 'Ask a follow-up…',
  note: 'Answers come from the CV.',
  sendLabel: 'Send',
  retry: 'Retry',
  errorContact: 'Or write to',
  panel: {
    welcome: 'Hi!',
    placeholder: 'Ask anything…',
    suggestions: ['Led a team?', 'Remote?', 'Stack?'],
  },
  sections: {
    experience: {
      label: 'about {subject}',
      welcome: 'Ask about {subject}.',
      placeholder: 'Ask about {subject}…',
      suggestions: ['What did he build?', 'Hardest part?', 'Which tools?'],
    },
    skills: {
      label: 'about his skills',
      welcome: 'Ask about skills.',
      placeholder: 'Ask about skills…',
      suggestions: ['Strongest?', 'Shipped?', 'Stack?'],
    },
  },
};

const sectionTitles = { experience: '~/experience', skills: '~/skills' };

describe('describeTopic', () => {
  it('describes the plain panel with no hint for the assistant', () => {
    expect(describeTopic(chat, sectionTitles, { kind: 'panel' })).toEqual({
      assistantLabel: 'artur-ai',
      welcome: 'Hi!',
      placeholder: 'Ask anything…',
      suggestions: ['Led a team?', 'Remote?', 'Stack?'],
      origin: { tag: 'from panel' },
    });
  });

  it('names the subject of an experience section in every text', () => {
    const view = describeTopic(chat, sectionTitles, { kind: 'experience', subject: 'UITOP' });
    expect(view.assistantLabel).toBe('artur-ai · about UITOP');
    expect(view.welcome).toBe('Ask about UITOP.');
    expect(view.placeholder).toBe('Ask about UITOP…');
  });

  it('tags a question with the section it was asked from', () => {
    const view = describeTopic(chat, sectionTitles, { kind: 'skills' });
    expect(view.origin.tag).toBe('from ~/skills');
  });

  it('tells the assistant which section and subject the visitor is looking at', () => {
    const { origin } = describeTopic(chat, sectionTitles, { kind: 'experience', subject: 'UITOP' });
    expect(origin.hint).toContain('~/experience');
    expect(origin.hint).toContain('UITOP');
  });
});
