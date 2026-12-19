import { useState } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { landingSectionIds } from './landingSectionIds';
import { PanelTabs } from './PanelTabs';
import './SkillsSection.css';

export const SkillsSection = () => {
  const { content, t } = useI18n();
  const groups = content.techStack;
  const [selectedId, setSelectedId] = useState(groups[0].id);
  const group = groups.find(({ id }) => id === selectedId) ?? groups[0];
  const summaries: Record<string, string> = t.landing.skills.summaries;

  const tabs = groups.map(({ id, title }) => ({
    id,
    label: <span className="landing-skills__group">{title}</span>,
  }));

  return (
    <section
      id={landingSectionIds.skills}
      className="landing-section"
      aria-labelledby="skills-title"
    >
      <h2 id="skills-title" className="landing-section__title">
        ~/skills
      </h2>
      <PanelTabs
        idPrefix="skills"
        label={t.landing.nav.skills}
        tabs={tabs}
        selectedId={group.id}
        onSelect={setSelectedId}
      >
        <p className="landing-skills__summary">{summaries[group.id]}</p>
        <ul className="landing-skills__tools">
          {group.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      </PanelTabs>
    </section>
  );
};
