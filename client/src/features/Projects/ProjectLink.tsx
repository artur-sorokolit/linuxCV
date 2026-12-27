import type { ReactNode } from 'react';
import { track } from '@/core/analytics/analytics';

type ProjectLinkProps = {
  projectId: string;
  href: string;
  type: 'demo' | 'source_code';
  children: ReactNode;
};

export const ProjectLink = ({ projectId, href, type, children }: ProjectLinkProps) => (
  <a
    className="project__link"
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    onClick={() =>
      track({
        name: 'project_link_clicked',
        properties: { project_id: projectId, link_type: type },
      })
    }
  >
    {children} ↗
  </a>
);
