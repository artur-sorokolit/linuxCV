import type { ReactNode } from 'react';
import './SectionHeader.css';

type SectionHeaderProps = {
  id: string;
  title: string;
  children?: ReactNode;
};

export const SectionHeader = ({ id, title, children }: SectionHeaderProps) => (
  <div className="section-header">
    <h2 id={id} className="landing-section__title">
      {title}
    </h2>
    {children}
  </div>
);
