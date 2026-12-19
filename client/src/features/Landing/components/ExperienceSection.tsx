import { useState } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { shortCompanyName } from '../chat/fillTemplate';
import { AskAiChip } from './AskAiChip';
import { HandwrittenNote } from './HandwrittenNote';
import { landingSectionIds } from './landingSectionIds';
import { PanelTabs } from './PanelTabs';
import { SectionHeader } from './SectionHeader';
import './ExperienceSection.css';

export const ExperienceSection = () => {
  const { content } = useI18n();
  const { experience, education, profile } = content;
  const [selectedSlug, setSelectedSlug] = useState(experience[0].slug);
  const job = experience.find(({ slug }) => slug === selectedSlug) ?? experience[0];
  const labels = content.landing.experience;

  const tabs = experience.map(({ slug, period }) => ({
    id: slug,
    label: (
      <>
        <span className="landing-experience__file">{slug}.ts</span>
        <span className="landing-experience__years">{period}</span>
      </>
    ),
  }));

  return (
    <section
      id={landingSectionIds.experience}
      className="landing-section"
      aria-labelledby="experience-title"
    >
      <SectionHeader id="experience-title" title={labels.title}>
        <AskAiChip
          label={labels.askAi}
          topic={{ kind: 'experience', subject: shortCompanyName(job.company) }}
        />
      </SectionHeader>
      <PanelTabs
        idPrefix="experience"
        label={content.landing.nav.experience}
        tabs={tabs}
        selectedId={job.slug}
        onSelect={setSelectedSlug}
        footer={
          <>
            <span className="landing-experience__spacer" />
            <HandwrittenNote>{labels.pickCompany}</HandwrittenNote>
          </>
        }
      >
        <h3 className="landing-experience__title">{job.title}</h3>
        <p className="landing-experience__meta">
          {job.company} · {job.period}
        </p>
        <p className="landing-experience__description">{job.description}</p>
        <ul className="landing-experience__highlights">
          {job.highlights.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>
        <p className="landing-experience__tags">{job.tags.join(' · ')}</p>
      </PanelTabs>
      <ul className="landing-experience__facts">
        <li className="landing-experience__fact">
          <span className="landing-experience__fact-label">{labels.education}</span>
          {education.degree.title}, {education.degree.institution}
        </li>
        <li className="landing-experience__fact">
          <span className="landing-experience__fact-label">{labels.basedIn}</span>
          {profile.location} · {labels.workRights}
        </li>
      </ul>
    </section>
  );
};
