import { useOS } from '@/core/os/OSContext';
import { LINKS } from '@/shared/constants/links';
import { profileData } from '@shared/data';
import './DesktopIntro.css';

const footerLinks = [
  { label: 'GitHub', href: LINKS.github, external: true },
  { label: 'LinkedIn', href: LINKS.linkedin, external: true },
  { label: 'Download CV (PDF)', href: LINKS.cv, external: false },
];

export const DesktopIntro = () => {
  const { initialWindowId } = useOS();
  const Heading = initialWindowId ? 'p' : 'h1';

  return (
    <div className="desktop-intro">
      <Heading className="desktop-intro__heading">
        <span className="desktop-intro__name">{profileData.name}</span>{' '}
        <span className="desktop-intro__role gradient-text">{profileData.role}</span>
      </Heading>
      <p className="desktop-intro__text">
        {profileData.shortBio} Based in {profileData.location}. Open a folder or ask the AI
        assistant anything about my work.
      </p>
      <footer className="desktop-intro__links">
        {footerLinks.map(({ label, href, external }) => (
          <a
            key={label}
            href={href}
            className="desktop-intro__link"
            {...(external
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : { download: 'Artur_Sorokolit_CV.pdf' })}
          >
            {label}
          </a>
        ))}
      </footer>
    </div>
  );
};
