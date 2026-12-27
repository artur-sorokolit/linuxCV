import { LazyMotion } from 'framer-motion';
import { loadMotionFeatures } from './core/motion/loadMotionFeatures';
import { OSProvider } from './core/os/OSProvider';
import { useOS } from './core/os/OSContext';
import { appConfigs } from './config/appConfig';
import { useWindowUrlSync } from './core/routing/useWindowUrlSync';
import { isLandingPath, routedWindowIds, windowIdForPath } from './core/routing/windowRoutes';

import { TopBar } from './ui/topBar/TopBar';
import { Window } from './ui/Window/Window';
import { ContactPrompt } from './ui/ContactPrompt/ContactPrompt';
import { DesktopFiles } from './ui/DesktopFiles/DesktopFiles';
import { DesktopIcons } from './ui/DesktopIcon/DesktopIcons';
import { Dock } from './ui/Dock/Dock';
import './App.css';
import { DesktopIntro } from './ui/DesktopIntro/DesktopIntro';
import { LandingPage } from '@/features/Landing/LandingPage';
import { I18nContext, useI18n, type LocaleBundle } from '@/i18n/I18nContext';

const Desktop = () => {
  const { isMobile, windows } = useOS();
  const { t } = useI18n();
  useWindowUrlSync();
  const isExploring = routedWindowIds.some((id) => id !== 'about' && windows[id]?.isOpen);

  return (
    <main className={`desktop ${isMobile ? 'desktop--mobile' : ''}`}>
      <TopBar />
      {isMobile && <DesktopIntro />}

      {!isMobile && (
        <>
          <div className="desktop-status">
            <span className="desktop-status-dot" />
            {t.desktop.status}
          </div>
          {!isExploring && <div className="desktop-hint">💡 {t.desktop.hint}</div>}
        </>
      )}

      {appConfigs.map(({ id, content }) => (
        <Window key={id} id={id}>
          {content}
        </Window>
      ))}

      <DesktopIcons />
      {!isMobile && (
        <>
          <DesktopFiles />
          <Dock />
          <ContactPrompt />
        </>
      )}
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
