import { useI18n } from '@/i18n/I18nContext';
import mePhoto from '@/shared/assets/images/me.webp?w=224;336&format=avif;webp&as=picture';
import { LINKS } from '@/shared/constants/links';
import { ProfileLinks } from '@/ui/ProfileLinks/ProfileLinks';
import { ResponsiveImage } from '@/ui/ResponsiveImage/ResponsiveImage';
import './AboutMe.css';

const AboutMe = () => {
  const { content } = useI18n();
  const { name, role } = content.profile;
  const { summary, location, available, facts } = content.desktop.about;

  return (
    <article className="about-me">
      <div className="about-me__intro">
        <div className="about-me__photo">
          <ResponsiveImage
            picture={mePhoto}
            alt={name}
            sizes="112px"
            className="about-me__photo-img"
          />
        </div>
        <div>
          <h2 className="about-me__name">{name}</h2>
          <p className="about-me__role">{role}</p>
          <p className="about-me__location">
            {location} ·{' '}
            <span className="about-me__available">
              <span className="about-me__dot" /> {available}
            </span>
          </p>
        </div>
      </div>

      <p className="about-me__summary">{summary}</p>

      <dl className="about-me__facts">
        {facts.map(({ value, label }) => (
          <div key={label} className="about-me__fact">
            <dt className="about-me__fact-label">{label}</dt>
            <dd className="about-me__fact-value">{value}</dd>
          </div>
        ))}
      </dl>

      <footer className="about-me__links">
        <ProfileLinks />
        <a className="link-chip link-chip--file" href={LINKS.cv} download={LINKS.cvFileName}>
          {LINKS.cvLabel} ↓
        </a>
      </footer>
    </article>
  );
};

export default AboutMe;
