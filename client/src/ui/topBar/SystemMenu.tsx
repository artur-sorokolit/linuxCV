import { useCallback, useRef, useState } from 'react';
import { homePath } from '@/core/routing/windowRoutes';
import { useI18n } from '@/i18n/I18nContext';
import powerIcon from '@/shared/assets/desktop/power.svg';
import { LINKS } from '@/shared/constants/links';
import { useDismiss } from '@/ui/useDismiss';
import './SystemMenu.css';

const confirmationMs = 2000;

export const SystemMenu = () => {
  const { content, locale, t } = useI18n();
  const [isOpen, setOpen] = useState(false);
  const [isCopied, setCopied] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(rootRef, isOpen, close);

  const copyEmail = async () => {
    await navigator.clipboard.writeText(LINKS.emailAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), confirmationMs);
  };

  return (
    <div className="system-menu" ref={rootRef}>
      <button
        type="button"
        className="system-menu__avatar"
        aria-label={t.topBar.openMenu}
        aria-expanded={isOpen}
        onClick={() => setOpen((open) => !open)}
      >
        {content.profile.name.charAt(0)}
      </button>
      {isOpen && (
        <div className="system-menu__panel">
          <div className="system-menu__user">
            <p className="system-menu__login">artur@dev</p>
            <p className="system-menu__session">
              {t.systemMenu.session(content.desktop.about.location)}
            </p>
          </div>
          <a className="system-menu__item" href={LINKS.cv} download={LINKS.cvFileName}>
            <span className="system-menu__title">{t.systemMenu.downloadCv}</span>
            <span className="system-menu__hint">{LINKS.cvLabel}</span>
          </a>
          <button type="button" className="system-menu__item" onClick={copyEmail}>
            <span className="system-menu__title" aria-live="polite">
              {isCopied ? t.systemMenu.copied : t.systemMenu.copyEmail}
            </span>
            <span className="system-menu__hint">{LINKS.emailAddress}</span>
          </button>
          <a className="system-menu__item system-menu__item--log-out" href={homePath(locale)}>
            <img src={powerIcon} alt="" width={16} height={16} />
            <span>
              <span className="system-menu__title">{t.systemMenu.logOut}</span>
              <span className="system-menu__hint">{t.systemMenu.logOutHint}</span>
            </span>
          </a>
        </div>
      )}
    </div>
  );
};
