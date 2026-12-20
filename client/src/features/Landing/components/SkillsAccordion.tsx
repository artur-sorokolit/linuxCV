import { useState } from 'react';
import './SkillsAccordion.css';

export type SkillsAccordionGroup = {
  id: string;
  title: string;
  tags: readonly string[];
};

type SkillsAccordionProps = {
  groups: readonly SkillsAccordionGroup[];
};

export const SkillsAccordion = ({ groups }: SkillsAccordionProps) => {
  const [openId, setOpenId] = useState<string | null>(groups[0]?.id ?? null);

  return (
    <div className="skills-accordion">
      {groups.map(({ id, title, tags }) => {
        const isOpen = id === openId;
        return (
          <div
            key={id}
            className={`skills-accordion__item${isOpen ? ' skills-accordion__item--open' : ''}`}
          >
            <h3 className="skills-accordion__heading">
              <button
                type="button"
                className="skills-accordion__head"
                aria-expanded={isOpen}
                aria-controls={`skills-accordion-${id}`}
                onClick={() => setOpenId(isOpen ? null : id)}
              >
                <span className="skills-accordion__title">{title}</span>
                <span className="skills-accordion__sign" aria-hidden="true">
                  {isOpen ? '–' : '+'}
                </span>
              </button>
            </h3>
            <p id={`skills-accordion-${id}`} className="skills-accordion__tags" hidden={!isOpen}>
              {tags.join(' · ')}
            </p>
          </div>
        );
      })}
    </div>
  );
};
