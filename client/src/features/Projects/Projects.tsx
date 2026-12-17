import { useState } from 'react';
import { useOS } from '@/core/os/OSContext';
import { m } from 'framer-motion';
import { track } from '@/core/analytics/analytics';
import { ExternalLink, Code } from 'lucide-react';
import { ResponsiveImage } from '@/ui/ResponsiveImage/ResponsiveImage';
import { useI18n } from '@/i18n/I18nContext';
import { type Project, useProjects } from './projectsData';
import './Projects.css';

const Projects = () => {
  const { openWindow, isMobile } = useOS();
  const { t } = useI18n();
  const projectsData = useProjects();
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  if (isMobile && activeProject) {
    return <ProjectDetail project={activeProject} />;
  }

  return (
    <div className="projects-container">
      <m.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="projects-grid-view"
      >
        <div className="projects-explorer-header">
          <div className="projects-explorer-path">
            <span className="path-segment">📁 {t.projects.root}</span>
            <span className="path-separator">/</span>
            <h1 className="path-segment active">
              <span aria-hidden="true">📂 </span>
              {t.projects.folder}
            </h1>
          </div>
          <div className="projects-explorer-info">{t.projects.itemCount(projectsData.length)}</div>
        </div>

        <div className="projects-grid">
          {projectsData.map((project) => (
            <div
              className="project-folder-icon"
              key={project.id}
              onClick={() => {
                track({
                  name: 'project_opened',
                  properties: { project_id: project.id, project_title: project.title },
                });
                if (isMobile) {
                  setActiveProject(project);
                } else {
                  openWindow(
                    `project-${project.id}`,
                    project.title,
                    <ProjectDetail project={project} />
                  );
                }
              }}
            >
              <div className="folder-icon-wrapper">
                <svg className="folder-svg" width="70" height="70" viewBox="0 0 70 70" fill="none">
                  <path
                    className="folder-back"
                    d="M6 16C6 13.7909 7.79086 12 10 12H24L31 19H60C62.2091 19 64 20.7909 64 23V56C64 58.2091 62.2091 60 60 60H10C7.79086 60 6 58.2091 6 56V16Z"
                    fill={`url(#folderBackGrad-${project.id})`}
                  />
                  <path
                    className="folder-front"
                    d="M6 24C6 21.7909 7.79086 20 10 20H60C62.2091 20 64 21.7909 64 24V56C64 58.2091 62.2091 60 60 60H10C7.79086 60 6 58.2091 6 56V24Z"
                    fill={`url(#folderFrontGrad-${project.id})`}
                    stroke="rgba(255, 255, 255, 0.12)"
                    strokeWidth="1.2"
                  />

                  <defs>
                    <linearGradient
                      id={`folderBackGrad-${project.id}`}
                      x1="6"
                      y1="12"
                      x2="64"
                      y2="60"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#a855f7" stopOpacity="0.45" />
                      <stop offset="1" stopColor="#4facfe" stopOpacity="0.2" />
                    </linearGradient>
                    <linearGradient
                      id={`folderFrontGrad-${project.id}`}
                      x1="6"
                      y1="20"
                      x2="64"
                      y2="60"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#a855f7" stopOpacity="0.3" />
                      <stop offset="1" stopColor="#00f2fe" stopOpacity="0.12" />
                    </linearGradient>
                  </defs>
                </svg>

                <div className="folder-logo-badge">
                  {project.logo ? (
                    <img
                      src={project.logo}
                      alt={project.title}
                      className={`folder-logo-img logo-img--${project.id}`}
                    />
                  ) : (
                    <span className="folder-logo-initial">{project.title.charAt(0)}</span>
                  )}
                </div>
              </div>
              <span className="folder-label">{project.title}</span>
            </div>
          ))}
        </div>
      </m.div>
    </div>
  );
};

interface ProjectDetailProps {
  project: Project;
}

export const ProjectDetail = ({ project }: ProjectDetailProps) => {
  const { t } = useI18n();
  const hasMedia = !!project.image || !!project.githubUrl || !!project.demoUrl;

  return (
    <div className="projects-container">
      <div className="project-detail-view">
        <div
          className={`project-detail-layout ${!hasMedia ? 'project-detail-layout--no-media' : ''}`}
        >
          {hasMedia && (
            <div className="project-detail-media">
              {project.image && (
                <div className="project-detail-img-container">
                  <ResponsiveImage
                    picture={project.image}
                    alt={project.title}
                    sizes="(max-width: 900px) min(100vw - 32px, 500px), 430px"
                    className="project-detail-img"
                  />
                </div>
              )}
              {(project.githubUrl || project.demoUrl) && (
                <div className="project-detail-actions">
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      onClick={() =>
                        track({
                          name: 'project_link_clicked',
                          properties: { project_id: project.id, link_type: 'source_code' },
                        })
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-btn project-btn--secondary"
                    >
                      <Code size={16} />
                      {t.projects.sourceCode}
                    </a>
                  )}
                  {project.demoUrl && (
                    <a
                      href={project.demoUrl}
                      onClick={() =>
                        track({
                          name: 'project_link_clicked',
                          properties: { project_id: project.id, link_type: 'demo' },
                        })
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-btn project-btn--primary"
                    >
                      <ExternalLink size={16} />
                      {t.projects.open}
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="project-detail-info">
            <div className="project-detail-header">
              <div className="project-detail-role">{project.role}</div>
              <h2 className="project-detail-title">{project.title}</h2>
              <p className="project-detail-subtitle">{project.subtitle}</p>
            </div>

            <div className="project-detail-section">
              <h3 className="project-detail-section-title">{t.projects.overview}</h3>
              <p className="project-detail-description">{project.description}</p>
            </div>

            <div className="project-detail-section">
              <h3 className="project-detail-section-title">{t.projects.techStack}</h3>
              <div className="project-detail-tags">
                {project.tags.map((tag) => (
                  <span className="project-detail-tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="project-detail-section">
              <h3 className="project-detail-section-title">{t.projects.contributions}</h3>
              <ul className="project-detail-highlights">
                {project.highlights.map((highlight, index) => (
                  <li key={index} className="project-detail-highlight-item">
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Projects;
