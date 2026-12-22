import { localeTags } from '@shared/data/locales';
import { useI18n } from '@/i18n/I18nContext';
import type { ChatSession } from '../chatTypes';

type ChatHistoryProps = {
  sessions: ChatSession[];
  currentSessionId: string | null;
  loadSession: (id: string) => void;
};

export const ChatHistory = ({ sessions, currentSessionId, loadSession }: ChatHistoryProps) => {
  const { locale, t } = useI18n();

  return (
    <section className="chat-history custom-scrollbar" aria-label={t.chat.historyTitle}>
      <p className="chat-history__title">{`// ${t.chat.historyTitle}`}</p>
      {sessions.map(({ id, title, created_at: createdAt }) => (
        <button
          key={id}
          type="button"
          className="chat-history__item"
          aria-current={currentSessionId === id}
          onClick={() => loadSession(id)}
        >
          <span className="chat-history__name">{title}</span>
          <span className="chat-history__date">
            {new Date(createdAt).toLocaleDateString(localeTags[locale])}
          </span>
        </button>
      ))}
      {sessions.length === 0 && <p className="chat-history__empty">{t.chat.noHistory}</p>}
    </section>
  );
};
