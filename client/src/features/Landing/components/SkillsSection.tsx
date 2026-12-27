import { useState } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { useMediaQuery } from '@/ui/useMediaQuery';
import { landingSectionIds } from './landingSectionIds';
import { AskAiChip } from './AskAiChip';
import { PanelTabs } from '@/ui/PanelTabs/PanelTabs';
import { SectionHeader } from './SectionHeader';
import { SkillsAccordion } from './SkillsAccordion';
import './SkillsSection.css';

export const SkillsSection = () => {
  const { content } = useI18n();
  const groups = content.techStack;
  const [selectedId, setSelectedId] = useState(groups[0].id);
  const group = groups.find(({ id }) => id === selectedId) ?? groups[0];
  const isPhone = useMediaQuery('(max-width: 640px)');
  const { title, summaries } = content.landing.skills;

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
      <SectionHeader id="skills-title" title={title}>
        <AskAiChip label={content.landing.skills.askAi} topic={{ kind: 'skills' }} />
      </SectionHeader>
      {isPhone ? (
        <SkillsAccordion groups={groups} />
      ) : (
        <PanelTabs
          idPrefix="skills"
          label={content.landing.nav.skills}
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
      )}
    </section>
  );
};
