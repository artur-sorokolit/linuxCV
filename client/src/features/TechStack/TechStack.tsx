import './TechStack.css';
import { useI18n } from '@/i18n/I18nContext';

const TechStack = () => {
  const { content, t } = useI18n();
  return (
    <div className="tech-stack">
      <div className="tech-stack__header">
        <h1 className="tech-stack__main-title">
          {t.tech.title} <span className="gradient-text">{t.tech.titleAccent}</span>
        </h1>
        <p className="tech-stack__main-subtitle">{t.tech.subtitle}</p>
      </div>
      <div className="tech-stack__categories">
        <div className="tech-stack__grid">
          {content.techStack.map((category) => (
            <div
              className="tech-stack-card"
              key={category.id}
              style={{ '--category-color': category.color } as React.CSSProperties}
            >
              <div className="tech-stack-card__header">
                <div
                  className="tech-stack-card__marker"
                  style={{ background: category.color }}
                ></div>
                <h3 className="tech-stack-card__title">{category.title}</h3>
              </div>
              <div className="tech-stack-card__tags">
                {category.tags.map((tag) => (
                  <span className="tech-stack-card__tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TechStack;
