import { Fragment } from 'react';
import type { ChatModel } from '@/core/config/chatConfig';
import { useI18n } from '@/i18n/I18nContext';

type ChatToolbarProps = {
  models: ChatModel[];
  selectedModel: ChatModel;
  setSelectedModel: (model: ChatModel) => void;
  isHistoryOpen: boolean;
  toggleHistory: () => void;
  startNewChat: () => void;
  ask: (question: string) => void;
};

export const ChatToolbar = ({
  models,
  selectedModel,
  setSelectedModel,
  isHistoryOpen,
  toggleHistory,
  startNewChat,
  ask,
}: ChatToolbarProps) => {
  const { t } = useI18n();

  const selectModel = (id: string) => {
    const model = models.find((candidate) => candidate.id === id);
    if (model) {
      setSelectedModel(model);
    }
  };

  return (
    <>
      <p className="terminal__hints">
        {t.chat.try}{' '}
        {t.chat.shortcuts.map(({ label, question }, index) => (
          <Fragment key={label}>
            {index > 0 && ' · '}
            <button type="button" className="terminal__hint" onClick={() => ask(question)}>
              {label}
            </button>
          </Fragment>
        ))}
      </p>
      <div className="terminal__hints terminal__hints--tools">
        <select
          className="terminal__model"
          aria-label={t.chat.model}
          value={selectedModel.id}
          onChange={(event) => selectModel(event.target.value)}
        >
          {models.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="terminal__hint"
          title={t.chat.previousChats}
          aria-expanded={isHistoryOpen}
          onClick={toggleHistory}
        >
          {t.chat.history}
        </button>
        <button
          type="button"
          className="terminal__hint"
          title={t.chat.newChat}
          onClick={startNewChat}
        >
          {t.chat.newChatShort}
        </button>
      </div>
    </>
  );
};
