import { useState, type FormEvent } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { useMediaQuery } from '@/ui/useMediaQuery';
import { TypedPlaceholder } from './TypedPlaceholder';

const MAX_MESSAGE_LENGTH = 4000;

type ChatInputProps = {
  input: string;
  setInput: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  isLoading: boolean;
  stopGeneration: () => void;
};

export const ChatInput = ({
  input,
  setInput,
  onSubmit,
  isLoading,
  stopGeneration,
}: ChatInputProps) => {
  const { content, t } = useI18n();
  const [isFocused, setFocused] = useState(false);
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isTyping = !isFocused && !input && !prefersReducedMotion;
  const { placeholder } = content.landing.chat.panel;

  return (
    <form className="terminal__form" onSubmit={onSubmit}>
      <span className="terminal__sign" aria-hidden="true">
        ›
      </span>
      <div className="terminal__field">
        <input
          type="text"
          className="terminal__input"
          aria-label={placeholder}
          placeholder={isTyping ? '' : placeholder}
          maxLength={MAX_MESSAGE_LENGTH}
          autoComplete="off"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {isTyping && <TypedPlaceholder questions={t.chat.questions} />}
      </div>
      {isLoading ? (
        <button
          type="button"
          className="terminal__key"
          aria-label={t.chat.stop}
          onClick={stopGeneration}
        >
          {t.chat.stopShort}
        </button>
      ) : (
        <button type="submit" className="terminal__key">
          {t.chat.enter}
        </button>
      )}
    </form>
  );
};
