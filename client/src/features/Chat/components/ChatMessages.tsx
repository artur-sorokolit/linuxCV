import { useI18n } from '@/i18n/I18nContext';
import React, { lazy, Suspense, type RefObject } from 'react';
import type { Message, StreamingReply } from '@/features/Chat/chatTypes';
import { StreamingMessage } from './StreamingMessage';
import aiIcon from '@/shared/assets/icons/chat.svg';

const MarkdownMessage = lazy(() => import('./MarkdownMessage'));

type Props = {
  messages: Message[];
  isLoading: boolean;
  streaming: StreamingReply | null;
  onStreamRevealed: () => void;
  messagesEndRef: RefObject<HTMLDivElement | null>;
};

export const ChatMessages: React.FC<Props> = ({
  messages,
  isLoading,
  streaming,
  onStreamRevealed,
  messagesEndRef,
}) => {
  const { t } = useI18n();
  const streamText = streaming?.text ?? '';
  return (
    <>
      {messages.length === 0 && (
        <div className="chat-panel__empty">
          <span className="chat-panel__empty-title">{t.chat.emptyTitle}</span>
          <span className="chat-panel__empty-sub">{t.chat.emptySubtitle}</span>
        </div>
      )}
      {messages.map((msg, i) => (
        <div key={i} className={`chat-msg-row chat-msg-row--${msg.role}`}>
          {msg.role === 'assistant' && (
            <div className="chat-msg__avatar">
              <img src={aiIcon} alt="AI" />
            </div>
          )}
          <div className={`chat-msg chat-msg--${msg.role}`}>
            <div className="chat-markdown">
              <Suspense fallback={<p>{msg.content}</p>}>
                <MarkdownMessage content={msg.content} />
              </Suspense>
            </div>
          </div>
        </div>
      ))}
      {streaming && streamText && (
        <div className="chat-msg-row chat-msg-row--assistant">
          <div className="chat-msg__avatar">
            <img src={aiIcon} alt="AI" />
          </div>
          <div className="chat-msg chat-msg--assistant chat-msg--streaming">
            <StreamingMessage
              text={streamText}
              done={streaming.done}
              onRevealed={onStreamRevealed}
            />
          </div>
        </div>
      )}
      {isLoading && !streamText && (
        <div className="chat-msg-row chat-msg-row--assistant">
          <div className="chat-msg__avatar">
            <img src={aiIcon} alt="AI" />
          </div>
          <div className="chat-msg chat-msg--assistant chat-msg--loading">
            <div className="typing-loader">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </>
  );
};
