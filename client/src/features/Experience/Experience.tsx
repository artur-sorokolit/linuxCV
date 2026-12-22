import { useI18n } from '@/i18n/I18nContext';
import { AppLink } from '@/ui/AppLink/AppLink';
import './Experience.css';

const Experience = () => {
  const { content, t } = useI18n();
  const { experience, projects } = content.desktop;

  return (
    <ul className="experience">
      {experience.map(({ slug, company, period, title, summary, results, projectId }) => {
        const project = projects.find(({ id }) => id === projectId);
        return (
          <li key={slug} className="experience__job">
            <div className="experience__where">
              <h2 className="experience__company">{company}</h2>
              <p className="experience__period">{period}</p>
            </div>
            <div className="experience__what">
              <h3 className="experience__title">{title}</h3>
              <p className="experience__summary">{summary}</p>
              <ul className="experience__results">
                {results.map(({ value, label }) => (
                  <li key={label} className="experience__result">
                    <strong className="experience__value">{value}</strong> {label}
                  </li>
                ))}
              </ul>
              {project && (
                <AppLink id="projects" view={project.id} className="experience__project">
                  {t.experience.builtHere} {project.title} →
                </AppLink>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export default Experience;
