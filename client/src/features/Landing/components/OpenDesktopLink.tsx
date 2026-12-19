import { desktopPath } from '@/core/routing/windowRoutes';
import { useI18n } from '@/i18n/I18nContext';
import { replayStartx } from '../hooks/startxReplay';
import './OpenDesktopLink.css';

export const OpenDesktopLink = () => {
  const { locale, t } = useI18n();
  return (
    <a className="open-desktop" href={desktopPath(locale)} onClick={replayStartx}>
      <span className="open-desktop__prompt">$</span>
      <span>{t.landing.nav.openDesktop}</span>
      <span className="open-desktop__arrow" aria-hidden="true">
        ↗
      </span>
    </a>
  );
};
