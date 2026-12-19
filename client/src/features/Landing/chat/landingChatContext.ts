import { createContext, useContext } from 'react';
import type { ChatTopic } from './chatTopic';

export interface LandingChatControls {
  isOpen: boolean;
  topic: ChatTopic;
  hasBeenOpened: boolean;
  open: (topic?: ChatTopic) => void;
  close: () => void;
}

export const LandingChatContext = createContext<LandingChatControls | null>(null);

export const useLandingChat = (): LandingChatControls => {
  const controls = useContext(LandingChatContext);
  if (!controls) {
    throw new Error('useLandingChat must be used inside LandingChatProvider');
  }
  return controls;
};
