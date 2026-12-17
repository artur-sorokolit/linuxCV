import { useWindowInfo } from '@/core/window/WindowInfoContext';
import mePhoto from '@/shared/assets/images/me.webp?w=320;640&format=avif;webp&as=picture';
import { ResponsiveImage } from '@/ui/ResponsiveImage/ResponsiveImage';
import { useI18n } from '@/i18n/I18nContext';
import './AboutMe.css';

const AboutMe = () => {
  const { isMaximized } = useWindowInfo();
  const { content, t } = useI18n();
  const profileData = content.profile;

  return (
    <article className={`about-me${isMaximized ? ' about-me--maximized' : ''}`}>
      <header className="about-me__intro">
        <div className="about-me__photo">
          <ResponsiveImage
            picture={mePhoto}
            alt={profileData.name}
            sizes="(max-width: 767px) 160px, 220px"
            className="about-me__photo-img"
          />
        </div>
        <div className="about-me__heading">
          <span className="about-me__greeting">{t.about.greeting}</span>
          <h1 className="about-me__title">
            <span className="gradient-text">{profileData.role}</span>
          </h1>
        </div>
      </header>

      <div className="about-me__story">
        {profileData.extendedBio.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </article>
  );
};

export default AboutMe;
