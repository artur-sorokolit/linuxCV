import { lazy, Suspense } from 'react';
import { useLandingChat } from './landingChatContext';

const ChatDrawer = lazy(() => import('./ChatDrawer'));

export const ChatDrawerHost = () => {
  const { hasBeenOpened } = useLandingChat();
  return hasBeenOpened ? (
    <Suspense fallback={null}>
      <ChatDrawer />
    </Suspense>
  ) : null;
};
