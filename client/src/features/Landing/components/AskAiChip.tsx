import { drawerId } from '../chat/drawerId';
import type { ChatTopic } from '../chat/chatTopic';
import { useLandingChat } from '../chat/landingChatContext';
import './AskAiChip.css';

const isSameTopic = (first: ChatTopic, second: ChatTopic): boolean =>
  first.kind === second.kind &&
  (first.kind !== 'experience' ||
    (second.kind === 'experience' && first.subject === second.subject));

type AskAiChipProps = {
  label: string;
  topic: ChatTopic;
};

export const AskAiChip = ({ label, topic }: AskAiChipProps) => {
  const { isOpen, topic: openTopic, open } = useLandingChat();
  const isActive = isOpen && isSameTopic(topic, openTopic);

  return (
    <button
      type="button"
      className={`ask-chip${isActive ? ' ask-chip--active' : ''}`}
      aria-expanded={isActive}
      aria-controls={drawerId}
      onClick={() => open(topic)}
    >
      <span aria-hidden="true">✦</span>
      {label}
    </button>
  );
};
