import { useI18n } from '@/i18n/I18nContext';
import { landingSectionIds } from './landingSectionIds';
import { LandingLanguages } from './LandingLanguages';
import { OpenDesktopLink } from './OpenDesktopLink';
import './LandingNav.css';

export const LandingNav = () => {
  const { t } = useI18n();
  const { nav } = t.landing;
  const links = [
    { id: landingSectionIds.experience, label: nav.experience },
    { id: landingSectionIds.skills, label: nav.skills },
    { id: landingSectionIds.contact, label: nav.contact },
  ];

  return (
    <header className="landing-nav">
      <a className="landing-nav__brand" href="#top">
        ~/artur-sorokolit.uk
      </a>
      <nav className="landing-nav__links" aria-label={nav.label}>
        {links.map(({ id, label }) => (
          <a key={id} className="landing-nav__link" href={`#${id}`}>
            {label}
          </a>
        ))}
      </nav>
      <div className="landing-nav__actions">
        <LandingLanguages />
        <OpenDesktopLink />
      </div>
    </header>
  );
};
