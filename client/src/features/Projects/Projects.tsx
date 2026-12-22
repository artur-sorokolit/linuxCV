import { useState } from 'react';
import { track } from '@/core/analytics/analytics';
import { useOS } from '@/core/os/OSContext';
import { useI18n } from '@/i18n/I18nContext';
import { filterProjects, projectFilters, type ProjectFilter } from './projectFilter';
import { ProjectDetail } from './ProjectDetail';
import { ProjectFolder } from './ProjectFolder';
import './Projects.css';

const Projects = () => {
  const { windows, openWindow } = useOS();
  const { content, t } = useI18n();
  const [filter, setFilter] = useState<ProjectFilter>('all');
  const { projects } = content.desktop;
  const opened = projects.find(({ id }) => id === windows.projects?.view);

  if (opened) {
    return <ProjectDetail project={opened} onBack={() => openWindow('projects')} />;
  }

  const visible = filterProjects(projects, filter);
  const fullTitles = new Map(content.projects.map(({ id, title }) => [id, title]));

  return (
    <div className="projects">
      <div className="projects__filters" role="group" aria-label={t.projects.filter}>
        {projectFilters.map((option) => (
          <button
            key={option}
            type="button"
            className="projects__filter"
            aria-pressed={option === filter}
            onClick={() => setFilter(option)}
          >
            {t.projects[option]}
            <span className="projects__filter-count">
              {filterProjects(projects, option).length}
            </span>
          </button>
        ))}
      </div>
      <div className="projects__explorer">
        <div className="projects__path">
          <span>
            {t.projects.root} / <span className="projects__here">{t.projects.folder}</span>
          </span>
          <span className="projects__count">{t.projects.itemCount(visible.length)}</span>
        </div>
        <ul className="projects__grid">
          {visible.map((project) => (
            <li key={project.id}>
              <ProjectFolder
                project={project}
                fullTitle={fullTitles.get(project.id) ?? project.title}
                onOpen={() => {
                  track({
                    name: 'project_opened',
                    properties: { project_id: project.id, project_title: project.title },
                  });
                  openWindow('projects', project.id);
                }}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Projects;
