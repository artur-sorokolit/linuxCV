import { desktopPath } from '@/core/routing/windowRoutes';
import { useI18n } from '@/i18n/I18nContext';
import { replayStartx } from '../hooks/startxReplay';
import './OpenDesktopLink.css';

export const OpenDesktopLink = () => {
  const { locale, content } = useI18n();
  return (
    <a className="open-desktop" href={desktopPath(locale)} onClick={replayStartx}>
      <span className="open-desktop__prompt">$</span>
      <span>{content.landing.nav.openDesktop}</span>
      <span className="open-desktop__arrow" aria-hidden="true">
        ↗
      </span>
    </a>
  );
};
