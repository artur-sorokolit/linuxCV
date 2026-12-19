import { m, AnimatePresence } from 'framer-motion';
import { useOS } from '@/core/os/OSContext';
import { homePath } from '@/core/routing/windowRoutes';
import { localeTags } from '@shared/data/locales';
import { useI18n } from '@/i18n/I18nContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useMinuteClock } from './useMinuteClock';
import './TopBar.css';

import wifiIcon from '@/shared/assets/panels/wifi1.svg';
import soundIcon from '@/shared/assets/panels/sound.svg';
import batteryIcon from '@/shared/assets/panels/battery.svg';
import avatarIcon from '@/shared/assets/panels/avatar.svg';

export const TopBar = () => {
  const { windows, activeWindowId } = useOS();
  const time = useMinuteClock();
  const { locale, t, content } = useI18n();
  const localeTag = localeTags[locale];

  const activeTitle =
    activeWindowId && windows[activeWindowId]?.isOpen
      ? windows[activeWindowId].title
      : t.topBar.activities;

  return (
    <div className="topbar">
      <div className="topbar__left">
        <span className="topbar__user">~/artur.dev</span>
        <a className="topbar__landing" href={homePath(locale)}>
          {content.landing.desktop.backToLanding}
        </a>
        <AnimatePresence mode="wait" initial={false}>
          <m.span
            key={activeTitle}
            className="topbar__active"
            initial={{ y: -12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 12, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
          >
            {activeTitle}
          </m.span>
        </AnimatePresence>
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
                month: 'long',
              })}
            </span>
          </>
        )}
      </div>
      <div className="topbar__right">
        <LanguageSwitcher />
        <img src={wifiIcon} alt="" className="topbar__icon" />
        <img src={soundIcon} alt="" className="topbar__icon" />
        <img src={batteryIcon} alt="" className="topbar__icon" />
        <span className="topbar__battery">100%</span>
        <img src={avatarIcon} alt="" className="topbar__avatar" />
      </div>
    </div>
  );
};
