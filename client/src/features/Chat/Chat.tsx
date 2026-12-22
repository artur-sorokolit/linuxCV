import type { FormEvent } from 'react';
import { ChatHistory } from './components/ChatHistory';
import { ChatInput } from './components/ChatInput';
import { ChatMessages } from './components/ChatMessages';
import { ChatToolbar } from './components/ChatToolbar';
import { Whoami } from './components/Whoami';
import { useChatService } from './useChatService';
import './Chat.css';

const Chat = () => {
  const {
    messages,
    sessions,
    currentSessionId,
    models,
    selectedModel,
    setSelectedModel,
    isLoading,
    input,
    setInput,
    isHistoryOpen,
    setHistoryOpen,
    messagesEndRef,
    messagesScrollRef,
    streaming,
    onStreamRevealed,
    startNewChat,
    loadSession,
    sendMessage,
    retryLastMessage,
    stopGeneration,
  } = useChatService();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="terminal">
      <div className="terminal__output custom-scrollbar" ref={messagesScrollRef}>
        <Whoami />
        <ChatMessages
          messages={messages}
          isLoading={isLoading}
          streaming={streaming}
          onStreamRevealed={onStreamRevealed}
          onRetry={retryLastMessage}
        />
        <div ref={messagesEndRef} />
      </div>
      {isHistoryOpen && (
        <ChatHistory
          sessions={sessions}
          currentSessionId={currentSessionId}
          loadSession={loadSession}
        />
      )}
      <div className="terminal__controls">
        <ChatInput
          input={input}
          setInput={setInput}
          onSubmit={submit}
          isLoading={isLoading}
          stopGeneration={stopGeneration}
        />
        <ChatToolbar
          models={models}
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
          isHistoryOpen={isHistoryOpen}
          toggleHistory={() => setHistoryOpen(!isHistoryOpen)}
          startNewChat={startNewChat}
          ask={(question) => void sendMessage(question, true)}
        />
      </div>
    </div>
  );
};

export default Chat;
