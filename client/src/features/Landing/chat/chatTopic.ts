import type { LandingContent } from '@shared/data/landing';
import type { MessageOrigin } from '@/features/Chat/chatTypes';
import { fillTemplate } from './fillTemplate';

export type ChatTopic =
  | { kind: 'panel' }
  | { kind: 'experience'; subject: string }
  | { kind: 'skills' };

export interface TopicView {
  assistantLabel: string;
  welcome: string;
  placeholder: string;
  suggestions: readonly string[];
  origin: MessageOrigin;
}

type SectionTitles = Record<'experience' | 'skills', string>;

const valuesFor = (topic: ChatTopic): Record<string, string> =>
  topic.kind === 'experience' ? { subject: topic.subject } : {};

const sectionHint = (title: string, topic: ChatTopic): string =>
  topic.kind === 'experience'
    ? `Context: the visitor asks from the "${title}" section of the landing page, about ${topic.subject}.`
    : `Context: the visitor asks from the "${title}" section of the landing page.`;

export const describeTopic = (
  chat: LandingContent['chat'],
  sectionTitles: SectionTitles,
  panelSuggestions: readonly string[],
  topic: ChatTopic
): TopicView => {
  if (topic.kind === 'panel') {
    return {
      assistantLabel: chat.assistantName,
      welcome: chat.panel.welcome,
      placeholder: chat.panel.placeholder,
      suggestions: panelSuggestions,
      origin: { tag: chat.fromPanel },
    };
  }
  const section = chat.sections[topic.kind];
  const values = valuesFor(topic);
  const title = sectionTitles[topic.kind];
  return {
    assistantLabel: `${chat.assistantName} · ${fillTemplate(section.label, values)}`,
    welcome: fillTemplate(section.welcome, values),
    placeholder: fillTemplate(section.placeholder, values),
    suggestions: section.suggestions,
    origin: { tag: `${chat.from} ${title}`, hint: sectionHint(title, topic) },
  };
};
