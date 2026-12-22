import { track } from '@/core/analytics/analytics';
import { LINKS } from '@/shared/constants/links';
import './ProfileLinks.css';

const profiles = [
  { id: 'github', label: 'GitHub', href: LINKS.github },
  { id: 'linkedin', label: 'LinkedIn', href: LINKS.linkedin },
] as const;

export const ProfileLinks = () => (
  <>
    {profiles.map(({ id, label, href }) => (
      <a
        key={id}
        className="link-chip"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track({ name: 'contact_link_clicked', properties: { link_type: id } })}
      >
        {label} ↗
      </a>
    ))}
  </>
);
