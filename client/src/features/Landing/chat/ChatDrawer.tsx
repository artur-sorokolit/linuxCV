import { drawerId } from './drawerId';
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { StreamingMessage } from '@/features/Chat/components/StreamingMessage';
import { useChatService } from '@/features/Chat/useChatService';
import { useI18n } from '@/i18n/I18nContext';
import { LINKS } from '@/shared/constants/links';
import { describeTopic } from './chatTopic';
import { useLandingChat } from './landingChatContext';
import './ChatDrawer.css';

const MarkdownMessage = lazy(() => import('@/features/Chat/components/MarkdownMessage'));

const MAX_MESSAGE_LENGTH = 4000;
const SUGGESTIONS_AT_START = 3;
const SUGGESTIONS_IN_CONVERSATION = 2;

const ChatDrawer = () => {
  const { content, t } = useI18n();
  const { isOpen, topic, close } = useLandingChat();
  const {
    messages,
    isLoading,
    input,
    setInput,
    streaming,
    onStreamRevealed,
    messagesEndRef,
    messagesScrollRef,
    startNewChat,
    sendMessage,
    retryLastMessage,
  } = useChatService();
  const [isShown, setShown] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { chat, experience, skills } = content.landing;
  const view = describeTopic(
    chat,
    { experience: experience.title, skills: skills.title },
    t.chat.suggestions,
    topic
  );
  const hasConversation = messages.length > 0;
  const asked = new Set(messages.map((message) => message.content));
  const suggestions = view.suggestions
    .filter((suggestion) => !asked.has(suggestion))
    .slice(0, hasConversation ? SUGGESTIONS_IN_CONVERSATION : SUGGESTIONS_AT_START);
  const streamText = streaming?.text ?? '';
  const lastIndex = messages.length - 1;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(isOpen));
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (isShown) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [isShown]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(input, false, view.origin);
  };

  return (
    <>
      <div
        className={`landing-chat__dim${isShown ? ' landing-chat__dim--open' : ''}`}
        onClick={close}
        aria-hidden="true"
      />
      <aside
        id={drawerId}
        className={`landing-chat${isShown ? ' landing-chat--open' : ''}`}
        role="dialog"
        aria-label={chat.title}
        inert={!isOpen}
      >
        <div className="landing-chat__top">
          <p className="landing-chat__title">{chat.title}</p>
          <div className="landing-chat__top-actions">
            <button
              type="button"
              className="landing-chat__top-button"
              aria-label={chat.clearLabel}
              onClick={startNewChat}
            >
              {chat.clear}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              className="landing-chat__top-button"
              aria-label={chat.closeLabel}
              onClick={close}
            >
              {chat.close}
            </button>
          </div>
        </div>

        <div className="landing-chat__messages" ref={messagesScrollRef} aria-live="polite">
          {!hasConversation && (
            <div className="landing-chat__answer">
              <p className="landing-chat__author">{view.assistantLabel}</p>
              <p className="landing-chat__text">{view.welcome}</p>
            </div>
          )}
          {messages.map((message, index) =>
            message.role === 'user' ? (
              <div key={index} className="landing-chat__question-row">
                <div className="landing-chat__question">
                  <p className="landing-chat__text">{message.content}</p>
                  {message.origin && <p className="landing-chat__tag">{message.origin.tag}</p>}
                </div>
              </div>
            ) : (
              <div key={index} className="landing-chat__answer">
                <p className="landing-chat__author">{chat.assistantName}</p>
                <div className="landing-chat__text landing-chat__markdown">
                  <Suspense fallback={<p>{message.content}</p>}>
                    <MarkdownMessage content={message.content} />
                  </Suspense>
                </div>
                {message.isError && index === lastIndex && (
                  <p className="landing-chat__recovery">
                    <button
                      type="button"
                      className="landing-chat__retry"
                      onClick={retryLastMessage}
                    >
                      {chat.retry}
                    </button>
                    {chat.errorContact} <a href={LINKS.email}>{LINKS.emailAddress}</a>
                  </p>
                )}
              </div>
            )
          )}
          {streaming && streamText && (
            <div className="landing-chat__answer">
              <p className="landing-chat__author">{chat.assistantName}</p>
              <div className="landing-chat__text">
                <StreamingMessage
                  text={streamText}
                  done={streaming.done}
                  onRevealed={onStreamRevealed}
                />
              </div>
            </div>
          )}
          {isLoading && !streamText && (
            <div className="landing-chat__answer">
              <p className="landing-chat__author">{chat.assistantName}</p>
              <div className="landing-chat__dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {suggestions.length > 0 && (
          <div className="landing-chat__suggestions">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="landing-chat__suggestion"
                onClick={() => void sendMessage(suggestion, true, view.origin)}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        <form className="landing-chat__form" onSubmit={submit}>
          <input
            ref={inputRef}
            className="landing-chat__input"
            type="text"
            value={input}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder={hasConversation ? chat.followUp : view.placeholder}
            aria-label={view.placeholder}
            onChange={(event) => setInput(event.target.value)}
          />
          <button type="submit" className="landing-chat__send" aria-label={chat.sendLabel}>
            ↵
          </button>
        </form>
        <p className="landing-chat__note">{chat.note}</p>
      </aside>
    </>
  );
};

export default ChatDrawer;
