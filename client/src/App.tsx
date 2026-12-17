import { AnimatePresence, LazyMotion } from 'framer-motion';
import { loadMotionFeatures } from './core/motion/loadMotionFeatures';
import { OSProvider } from './core/os/OSProvider';
import { useOS } from './core/os/OSContext';
import { appConfigs } from './config/appConfig';
import { useWindowUrlSync } from './core/routing/useWindowUrlSync';
import { windowIdForPath } from './core/routing/windowRoutes';

import { TopBar } from './ui/topBar/TopBar';
import { Window } from './ui/Window/Window';
import { DesktopIcon } from './ui/DesktopIcon/DesktopIcon';
import { Taskbar } from './ui/Taskbar/Taskbar';
import './App.css';
import Banner from './ui/banner/Banner';
import { DesktopIntro } from './ui/DesktopIntro/DesktopIntro';
import { DesktopChatWidget } from '@/features/Chat/components/DesktopChatWidget';

const Desktop = () => {
  const { isMobile, windows } = useOS();
  useWindowUrlSync();

  return (
    <main className={`desktop ${isMobile ? 'desktop--mobile' : ''}`}>
      <TopBar />
      <DesktopIntro />
      <Banner />

      {!isMobile && (
        <>
          <div className="desktop-status">
            <span className="desktop-status-dot" />
            Available for opportunities
          </div>
          <div className="desktop-hint">💡 Click on folders to explore my workspace</div>
        </>
      )}

      {!isMobile && <DesktopChatWidget />}

      <div className="desktop-icons">
        {appConfigs
          .filter((config) => isMobile || config.id !== 'chat')
          .map((config) => (
            <DesktopIcon key={config.id} id={config.id} title={config.title} icon={config.icon} />
          ))}
      </div>

      {appConfigs
        .filter((config) => isMobile || config.id !== 'chat')
        .map((config) => (
          <Window key={config.id} id={config.id} title={config.title}>
            {config.content}
          </Window>
        ))}

      {/* Dynamic programmatically opened windows */}
      {Object.values(windows)
        .filter((win) => !appConfigs.some((app) => app.id === win.id))
        .map((win) => (
          <Window key={win.id} id={win.id} title={win.title}>
            {win.content}
          </Window>
        ))}

      <AnimatePresence>
        {!isMobile && Object.keys(windows).length > 0 && <Taskbar />}
      </AnimatePresence>
    </main>
  );
};

type AppProps = {
  initialPath: string;
};

function App({ initialPath }: AppProps) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <OSProvider initialWindowId={windowIdForPath(initialPath)}>
        <Desktop />
      </OSProvider>
    </LazyMotion>
  );
}

export default App;
