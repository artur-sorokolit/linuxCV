import { LINKS } from '@/shared/constants/links';
import { useI18n } from '@/i18n/I18nContext';
import { CopyEmailButton } from './CopyEmailButton';
import { HandwrittenNote } from './HandwrittenNote';
import { LandingButton } from './LandingButton';
import { landingSectionIds } from './landingSectionIds';
import { StartxCard } from './StartxCard';
import './ContactSection.css';

export const ContactSection = () => {
  const { content } = useI18n();
  const { contact } = content.landing;
  return (
    <section
      id={landingSectionIds.contact}
      className="landing-contact"
      aria-labelledby="contact-title"
    >
      <div className="landing-contact__text">
        <h2 id="contact-title" className="landing-contact__heading">
          {contact.heading}
          <span className="landing-contact__accent">{contact.accent}</span>
        </h2>
        <div className="landing-contact__actions">
          <LandingButton variant="primary" href={LINKS.email}>
            {LINKS.emailAddress}
          </LandingButton>
          <CopyEmailButton />
          <HandwrittenNote className="landing-contact__note">{contact.reply}</HandwrittenNote>
        </div>
        <p className="landing-contact__links">
          <a href={LINKS.github} target="_blank" rel="noopener noreferrer">
            {contact.github}
          </a>
          <a href={LINKS.linkedin} target="_blank" rel="noopener noreferrer">
            {contact.linkedin}
          </a>
        </p>
      </div>
      <StartxCard />
    </section>
  );
};
