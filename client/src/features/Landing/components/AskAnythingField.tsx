import { useI18n } from '@/i18n/I18nContext';
import { drawerId } from '../chat/drawerId';
import { useLandingChat } from '../chat/landingChatContext';
import { useShortcutLabel } from '../hooks/useShortcutLabel';
import './AskAnythingField.css';

export const AskAnythingField = () => {
  const { content } = useI18n();
  const { isOpen, open } = useLandingChat();
  const shortcut = useShortcutLabel();
  const { chat } = content.landing;

  return (
    <button
      type="button"
      className={`ask-field${isOpen ? ' ask-field--active' : ''}`}
      aria-label={chat.askLabel}
      aria-expanded={isOpen}
      aria-controls={drawerId}
      onClick={() => open()}
    >
      <span className="ask-field__spark" aria-hidden="true">
        ✦
      </span>
      <span className="ask-field__placeholder">{chat.panel.placeholder}</span>
      <kbd className="ask-field__shortcut">{shortcut}</kbd>
    </button>
  );
};
