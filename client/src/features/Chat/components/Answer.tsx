import { lazy, Suspense } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { AppLink } from '@/ui/AppLink/AppLink';
import type { Message } from '../chatTypes';
import { mentionedWindow } from '../mentionedWindow';

const MarkdownMessage = lazy(() => import('./MarkdownMessage'));

type AnswerProps = {
  message: Message;
  onRetry?: () => void;
};

export const Answer = ({ message, onRetry }: AnswerProps) => {
  const { content, t } = useI18n();
  const windowId = message.isError ? undefined : mentionedWindow(message.content, t.windowTitles);

  return (
    <div className={`terminal__answer${message.isError ? ' terminal__answer--error' : ''}`}>
      <div className="terminal__markdown">
        <Suspense fallback={<p>{message.content}</p>}>
          <MarkdownMessage content={message.content} />
        </Suspense>
      </div>
      {windowId && (
        <AppLink id={windowId} className="terminal__link terminal__link--small">
          {t.chat.openWindow} {t.windowTitles[windowId]}
        </AppLink>
      )}
      {message.isError && onRetry && (
        <button type="button" className="terminal__link terminal__link--small" onClick={onRetry}>
          {content.landing.chat.retry}
        </button>
      )}
    </div>
  );
};
