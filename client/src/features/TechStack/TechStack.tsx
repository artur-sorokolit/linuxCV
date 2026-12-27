import { useState } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { PanelTabs } from '@/ui/PanelTabs/PanelTabs';
import './TechStack.css';

const TechStack = () => {
  const { content, t } = useI18n();
  const { techStack } = content.desktop;
  const [selectedId, setSelectedId] = useState(techStack[0].id);
  const selected = techStack.find(({ id }) => id === selectedId) ?? techStack[0];
  const tabs = techStack.map(({ id, title, tags }) => ({
    id,
    label: (
      <>
        <span className="tech-stack__tab-title">{title}</span>
        <span className="tech-stack__tab-count">{t.tech.toolCount(tags.length)}</span>
      </>
    ),
  }));

  return (
    <div className="tech-stack">
      <PanelTabs
        idPrefix="tech-stack"
        label={t.tech.categories}
        tabs={tabs}
        selectedId={selected.id}
        onSelect={setSelectedId}
      >
        <h2 className="tech-stack__heading">{selected.heading}</h2>
        <p className="tech-stack__path">
          ~/tech-stack/{selected.id} · {t.tech.toolCount(selected.tags.length)}
        </p>
        <p className="tech-stack__summary">{selected.summary}</p>
        <ul className="tech-stack__tags">
          {selected.tags.map((tag) => (
            <li key={tag} className="tech-stack__tag">
              {tag}
            </li>
          ))}
        </ul>
      </PanelTabs>
    </div>
  );
};

export default TechStack;
