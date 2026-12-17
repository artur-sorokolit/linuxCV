import { localeTags } from '@shared/data/locales';
import { useI18n } from '@/i18n/I18nContext';
import React from 'react';
import type { ChatSession } from '@/features/Chat/chatTypes';

type Props = {
  sessions: ChatSession[];
  currentSessionId: string | null;
  loadSession: (id: string) => void;
};

export const ChatHistory: React.FC<Props> = ({ sessions, currentSessionId, loadSession }) => {
  const { locale, t } = useI18n();
  return (
    <div className="chat-history-list">
      <div className="chat-history-title">{t.chat.historyTitle}</div>
      {sessions.map((s) => (
        <div
          key={s.id}
          className={`chat-history-item ${currentSessionId === s.id ? 'active' : ''}`}
          onClick={() => loadSession(s.id)}
        >
          <div className="chat-history-item-title">{s.title}</div>
          <div className="chat-history-item-meta">
            {new Date(s.created_at).toLocaleDateString(localeTags[locale])}
          </div>
        </div>
      ))}
      {sessions.length === 0 && <div className="chat-history-empty">{t.chat.noHistory}</div>}
    </div>
  );
};
