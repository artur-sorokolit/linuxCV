import photo from '@/shared/assets/landing/photo.jpg';
import { LINKS } from '@/shared/constants/links';
import { useI18n } from '@/i18n/I18nContext';
import { DotGrid } from './DotGrid';
import { HandwrittenNote } from './HandwrittenNote';
import { LandingButton } from './LandingButton';
import { TypedHeadline } from './TypedHeadline';
import './Hero.css';

export const Hero = () => {
  const { content } = useI18n();
  const { hero } = content.landing;

  return (
    <section className="hero">
      <DotGrid />
      <div className="hero__fade" />
      <div className="hero__text">
        <p className="hero__prompt">
          <span className="hero__prompt-user">{hero.promptUser}</span>
          {hero.promptCommand}
        </p>
        <TypedHeadline text={hero.headline} />
        <p className="hero__intro">{hero.intro}</p>
        <div className="hero__actions">
          <LandingButton variant="primary" href={LINKS.email}>
            {hero.emailMe}
          </LandingButton>
          <LandingButton variant="secondary" href={LINKS.cv} download="Artur_Sorokolit_CV.pdf">
            {hero.downloadCv}
          </LandingButton>
        </div>
      </div>
      <figure className="hero__photo">
        <HandwrittenNote className="hero__ai-note">{hero.aiNote}</HandwrittenNote>
        <img
          className="hero__photo-image"
          src={photo}
          alt={hero.photoAlt}
          width="400"
          height="400"
          fetchPriority="high"
        />
        <figcaption className="hero__photo-caption">{hero.photoCaption}</figcaption>
      </figure>
    </section>
  );
};
