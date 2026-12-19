import type { Locale } from '@shared/data/locales';
import { homePath } from '@/core/routing/windowRoutes';
import { useI18n } from '@/i18n/I18nContext';
import './LandingLanguages.css';

const offeredLocales: Locale[] = ['en', 'uk'];

const shortNames: Record<Locale, string> = { en: 'EN', uk: 'УКР', ru: 'РУС' };

export const LandingLanguages = () => {
  const { locale, content } = useI18n();
  return (
    <ul className="landing-languages" aria-label={content.landing.nav.languages}>
      {offeredLocales.map((target) => (
        <li key={target}>
          <a
            className="landing-languages__link"
            href={homePath(target)}
            hrefLang={target}
            lang={target}
            aria-current={target === locale ? 'true' : undefined}
          >
            {shortNames[target]}
          </a>
        </li>
      ))}
    </ul>
  );
};
