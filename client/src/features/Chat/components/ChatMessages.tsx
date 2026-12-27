import type { Message, StreamingReply } from '../chatTypes';
import { Answer } from './Answer';
import { Prompt } from './Prompt';
import { StreamingMessage } from './StreamingMessage';

type ChatMessagesProps = {
  messages: Message[];
  isLoading: boolean;
  streaming: StreamingReply | null;
  onStreamRevealed: () => void;
  onRetry: () => void;
};

export const ChatMessages = ({
  messages,
  isLoading,
  streaming,
  onStreamRevealed,
  onRetry,
}: ChatMessagesProps) => {
  const isThinking = isLoading && !streaming?.text;

  return (
    <div className="terminal__conversation" aria-live="polite">
      {messages.map((message, index) =>
        message.role === 'user' ? (
          <Prompt key={index} command={`ask "${message.content}"`} />
        ) : (
          <Answer
            key={index}
            message={message}
            onRetry={index === messages.length - 1 ? onRetry : undefined}
          />
        )
      )}
      {streaming?.text && (
        <div className="terminal__answer">
          <StreamingMessage
            text={streaming.text}
            done={streaming.done}
            onRevealed={onStreamRevealed}
          />
        </div>
      )}
      {isThinking && (
        <div className="terminal__answer" aria-hidden="true">
          <span className="terminal__caret terminal__caret--waiting" />
        </div>
      )}
    </div>
  );
};
