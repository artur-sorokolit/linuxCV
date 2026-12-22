import type { DesktopProject } from '@shared/data/desktop';
import { useI18n } from '@/i18n/I18nContext';
import { AppLink } from '@/ui/AppLink/AppLink';
import { ResponsiveImage } from '@/ui/ResponsiveImage/ResponsiveImage';
import { ProjectLink } from './ProjectLink';
import { projectVisuals } from './projectVisuals';

type ProjectDetailProps = {
  project: DesktopProject;
  onBack: () => void;
};

export const ProjectDetail = ({ project, onBack }: ProjectDetailProps) => {
  const { t } = useI18n();
  const { id, slug, title, summary, built, role, years, employer, stack } = project;
  const screenshot = projectVisuals[id]?.screenshot;

  return (
    <div className="project">
      <div className="projects__path">
        <span>
          <button type="button" className="project__back" onClick={onBack}>
            ← {t.projects.root} / {t.projects.folder}
          </button>{' '}
          / <span className="projects__here">{slug}</span>
        </span>
      </div>
      <div className="project__columns">
        <div className="project__side">
          {screenshot && (
            <div className="project__screenshot">
              <ResponsiveImage
                picture={screenshot}
                alt={title}
                sizes="(max-width: 767px) calc(100vw - 40px), 280px"
                className="project__screenshot-img"
              />
            </div>
          )}
          {project.demoUrl && (
            <ProjectLink projectId={id} href={project.demoUrl} type="demo">
              {t.projects.openSite}
            </ProjectLink>
          )}
          {project.githubUrl && (
            <ProjectLink projectId={id} href={project.githubUrl} type="source_code">
              {t.projects.sourceCode}
            </ProjectLink>
          )}
          <dl className="project__meta">
            <dt>{t.projects.role}</dt>
            <dd>{role}</dd>
            {years && (
              <>
                <dt>{t.projects.when}</dt>
                <dd>{years}</dd>
              </>
            )}
            <dt>{t.projects.where}</dt>
            <dd>
              {employer ? (
                <AppLink id="experience" className="project__employer">
                  {employer} · {t.projects.seeExperience} →
                </AppLink>
              ) : (
                t.projects.personalProject
              )}
            </dd>
          </dl>
        </div>
        <div className="project__info">
          <h2 className="project__title">{title}</h2>
          <p className="project__summary">{summary}</p>
          <h3 className="project__section">{`// ${t.projects.built}`}</h3>
          <p className="project__built">{built}</p>
          <h3 className="project__section">{`// ${t.projects.stack}`}</h3>
          <ul className="project__stack">
            {stack.map((tool) => (
              <li key={tool} className="project__tool">
                {tool}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
