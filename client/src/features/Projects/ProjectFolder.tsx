import type { DesktopProject } from '@shared/data/desktop';
import { projectVisuals } from './projectVisuals';

type ProjectFolderProps = {
  project: DesktopProject;
  fullTitle: string;
  onOpen: () => void;
};

export const ProjectFolder = ({
  project: { id, title },
  fullTitle,
  onOpen,
}: ProjectFolderProps) => {
  const logo = projectVisuals[id]?.logo;

  return (
    <button type="button" className="project-folder" onClick={onOpen}>
      <span className="project-folder__icon">
        <span className="project-folder__badge">
          {logo ? (
            <img src={logo} alt="" className={`project-folder__logo project-folder__logo--${id}`} />
          ) : (
            title.charAt(0)
          )}
        </span>
      </span>
      <span className="project-folder__title">{fullTitle}</span>
    </button>
  );
};
