import { AnimatePresence, LazyMotion } from 'framer-motion';
import { loadMotionFeatures } from './core/motion/loadMotionFeatures';
import { OSProvider } from './core/os/OSProvider';
import { useOS } from './core/os/OSContext';
import { appConfigs } from './config/appConfig';
import { useWindowUrlSync } from './core/routing/useWindowUrlSync';
import { isLandingPath, windowIdForPath } from './core/routing/windowRoutes';

import { TopBar } from './ui/topBar/TopBar';
import { Window } from './ui/Window/Window';
import { DesktopIcon } from './ui/DesktopIcon/DesktopIcon';
import { Taskbar } from './ui/Taskbar/Taskbar';
import './App.css';
import Banner from './ui/banner/Banner';
import { DesktopIntro } from './ui/DesktopIntro/DesktopIntro';
import { DesktopChatWidget } from '@/features/Chat/components/DesktopChatWidget';
import { LandingPage } from '@/features/Landing/LandingPage';
import { I18nContext, useI18n, type LocaleBundle } from '@/i18n/I18nContext';

const Desktop = () => {
  const { isMobile, windows } = useOS();
  const { t } = useI18n();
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
            {t.desktop.status}
          </div>
          <div className="desktop-hint">💡 {t.desktop.hint}</div>
        </>
      )}

      {!isMobile && <DesktopChatWidget />}

      <div className="desktop-icons">
        {appConfigs
          .filter((config) => isMobile || config.id !== 'chat')
          .map((config) => (
            <DesktopIcon
              key={config.id}
              id={config.id}
              title={t.windowTitles[config.id]}
              icon={config.icon}
            />
          ))}
      </div>

      {appConfigs
        .filter((config) => isMobile || config.id !== 'chat')
        .map((config) => (
          <Window key={config.id} id={config.id} title={t.windowTitles[config.id]}>
            {config.content}
          </Window>
        ))}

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
  bundle: LocaleBundle;
};

function App({ initialPath, bundle }: AppProps) {
  return (
    <I18nContext.Provider value={bundle}>
      {isLandingPath(initialPath) ? (
        <LandingPage />
      ) : (
        <LazyMotion features={loadMotionFeatures} strict>
          <OSProvider initialWindowId={windowIdForPath(initialPath)}>
            <Desktop />
          </OSProvider>
        </LazyMotion>
      )}
    </I18nContext.Provider>
  );
}

export default App;
