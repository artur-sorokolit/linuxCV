import { useWindowInfo } from '@/core/window/WindowInfoContext';
import mePhoto from '@/shared/assets/images/me.webp?w=320;640&format=avif;webp&as=picture';
import { ResponsiveImage } from '@/ui/ResponsiveImage/ResponsiveImage';
import { profileData } from '@shared/data';
import './AboutMe.css';

const AboutMe = () => {
  const { isMaximized } = useWindowInfo();

  return (
    <div className={`about-me${isMaximized ? ' about-me--maximized' : ''}`}>
      <div className="about-me__photo">
        <ResponsiveImage
          picture={mePhoto}
          alt={profileData.name}
          sizes="(max-width: 767px) 200px, 360px"
          className="about-me__photo-img"
        />
      </div>

      <div className="about-me__info">
        <span className="about-me__greeting">Hi, I&apos;m Artur,</span>
        <h2 className="about-me__title">
          <span className="gradient-text">
            A Full-Stack <br />
            Developer
          </span>
        </h2>
        <p className="about-me__location">{profileData.location}</p>
        <p className="about-me__bio">{profileData.shortBio}</p>

        {isMaximized && (
          <div className="about-me__bio--extended">
            {profileData.extendedBio.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AboutMe;
