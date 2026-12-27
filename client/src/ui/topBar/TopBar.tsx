import { localeTags } from '@shared/data/locales';
import { useOpenApp } from '@/core/os/useOpenApp';
import { homePath } from '@/core/routing/windowRoutes';
import { useI18n } from '@/i18n/I18nContext';
import batteryIcon from '@/shared/assets/desktop/battery.svg';
import ethernetIcon from '@/shared/assets/desktop/ethernet.svg';
import powerIcon from '@/shared/assets/desktop/power.svg';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SoundToggle } from './SoundToggle';
import { SystemMenu } from './SystemMenu';
import { useMinuteClock } from './useMinuteClock';
import './TopBar.css';

export const TopBar = () => {
  const openApp = useOpenApp();
  const time = useMinuteClock();
  const { locale, t, content } = useI18n();
  const localeTag = localeTags[locale];

  return (
    <header className="topbar">
      <div className="topbar__left">
        <span className="topbar__user">{content.landing.nav.brand}</span>
        <span className="topbar__activities">{t.topBar.activities}</span>
        <a className="topbar__landing" href={homePath(locale)}>
          {content.landing.desktop.backToLanding}
        </a>
      </div>
      <div className="topbar__center">
        {time && (
          <>
            <span className="topbar__clock">
              {time.toLocaleTimeString(localeTag, {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              })}
            </span>
            <span className="topbar__date">
              {time.toLocaleDateString(localeTag, {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
            </span>
          </>
        )}
      </div>
      <div className="topbar__right">
        <button type="button" className="topbar__pitch" onClick={() => openApp('contact')}>
          <span className="topbar__pitch-text">{t.topBar.pitch}</span>
          <span className="topbar__pitch-command">$ {t.topBar.sendMessage} →</span>
        </button>
        <LanguageSwitcher />
        <img src={ethernetIcon} alt="" className="topbar__network" width={17} height={16} />
        <SoundToggle />
        <span className="topbar__battery">
          <img src={batteryIcon} alt="" width={19} height={20} />
          100%
        </span>
        <SystemMenu />
        <a className="topbar__log-out" href={homePath(locale)}>
          <img src={powerIcon} alt="" width={14} height={14} />
          {t.topBar.logOut}
        </a>
      </div>
    </header>
  );
};
