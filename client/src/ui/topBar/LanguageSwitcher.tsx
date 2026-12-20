import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { offeredLocales, type Locale } from '@shared/data/locales';
import { useOS } from '@/core/os/OSContext';
import { pathForTopWindow } from '@/core/routing/topWindowPath';
import { track } from '@/core/analytics/analytics';
import { useI18n } from '@/i18n/I18nContext';
import { suggestedLocale } from './suggestedLocale';
import './LanguageSwitcher.css';

const seenKey = 'linuxcv:language-switcher-seen';

const shortNames: Record<Locale, string> = { en: 'EN', uk: 'УКР', ru: 'РУС' };
const nativeNames: Record<Locale, string> = {
  en: 'English',
  uk: 'Українська',
  ru: 'Русский',
};
const hints: Record<Locale, string> = {
  en: 'This site is also available in English',
  uk: 'Сайт доступний українською',
  ru: 'Сайт доступен на русском',
};
const closeLabels: Record<Locale, string> = { en: 'Close', uk: 'Закрити', ru: 'Закрыть' };

const readSeen = () => {
  try {
    return localStorage.getItem(seenKey) === '1';
  } catch {
    return true;
  }
};

const seenListeners = new Set<() => void>();

const subscribeToSeen = (listener: () => void) => {
  seenListeners.add(listener);
  return () => {
    seenListeners.delete(listener);
  };
};

const markSeen = () => {
  try {
    localStorage.setItem(seenKey, '1');
  } catch {
    return;
  } finally {
    seenListeners.forEach((listener) => listener());
  }
};

const useSwitcherSeen = () => useSyncExternalStore(subscribeToSeen, readSeen, () => true);

export const LanguageSwitcher = () => {
  const { windows } = useOS();
  const { locale, t } = useI18n();
  const [isOpen, setOpen] = useState(false);
  const isSeen = useSwitcherSeen();
  const isHighlighted = !isSeen;
  const hintLocale = isSeen ? null : suggestedLocale(navigator.languages, locale);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const toggle = () => {
    markSeen();
    setOpen((open) => !open);
  };

  return (
    <div className="language-switcher" ref={rootRef}>
      <button
        type="button"
        className={`language-switcher__button${isHighlighted ? ' language-switcher__button--highlighted' : ''}`}
        aria-label={`${shortNames[locale]}, ${t.language.switcherLabel}`}
        title={t.language.switcherLabel}
        aria-haspopup="true"
        aria-expanded={isOpen}
        onClick={toggle}
      >
        <svg
          className="language-switcher__globe"
          viewBox="0 0 24 24"
          width="14"
          height="14"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
        <span lang={locale}>{shortNames[locale]}</span>
      </button>

      {isOpen && (
        <ul className="language-switcher__menu">
          {offeredLocales.map((target) => (
            <li key={target}>
              <a
                href={pathForTopWindow(windows, target)}
                hrefLang={target}
                lang={target}
                className="language-switcher__option"
                aria-current={target === locale ? 'true' : undefined}
                onClick={() =>
                  track({ name: 'language_switched', properties: { from: locale, to: target } })
                }
              >
                <span className="language-switcher__code">{shortNames[target]}</span>
                {nativeNames[target]}
              </a>
            </li>
          ))}
        </ul>
      )}

      {hintLocale && !isOpen && (
        <div className="language-switcher__hint" lang={hintLocale} role="status">
          <a
            href={pathForTopWindow(windows, hintLocale)}
            hrefLang={hintLocale}
            className="language-switcher__hint-link"
            onClick={() => {
              markSeen();
              track({ name: 'language_switched', properties: { from: locale, to: hintLocale } });
            }}
          >
            {hints[hintLocale]} →
          </a>
          <button
            type="button"
            className="language-switcher__hint-close"
            aria-label={closeLabels[hintLocale]}
            onClick={markSeen}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
};
