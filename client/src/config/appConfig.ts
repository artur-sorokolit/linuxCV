import { createElement } from 'react';
import type { AppConfig } from '@/shared/types/app';
import aboutIcon from '@/shared/assets/desktop/about.svg';
import contactIcon from '@/shared/assets/desktop/contact.svg';
import educationIcon from '@/shared/assets/desktop/education.svg';
import experienceIcon from '@/shared/assets/desktop/experience.svg';
import projectsIcon from '@/shared/assets/desktop/projects.svg';
import techIcon from '@/shared/assets/desktop/tech.svg';
import terminalIcon from '@/shared/assets/desktop/terminal.svg';

import AboutMe from '@/features/AboutMe/AboutMe';
import Chat from '@/features/Chat/Chat';
import Contact from '@/features/Contact/Contact';
import Education from '@/features/Education/Education';
import Experience from '@/features/Experience/Experience';
import Projects from '@/features/Projects/Projects';
import TechStack from '@/features/TechStack/TechStack';

export const appConfigs: AppConfig[] = [
  { id: 'about', icon: aboutIcon, path: '~/about', content: createElement(AboutMe) },
  {
    id: 'experience',
    icon: experienceIcon,
    path: '~/experience',
    content: createElement(Experience),
  },
  { id: 'projects', icon: projectsIcon, path: '~/projects', content: createElement(Projects) },
  { id: 'education', icon: educationIcon, path: '~/education', content: createElement(Education) },
  { id: 'tech', icon: techIcon, path: '~/tech-stack', content: createElement(TechStack) },
  { id: 'contact', icon: contactIcon, path: '~/contact', content: createElement(Contact) },
  { id: 'chat', icon: terminalIcon, path: 'zsh', content: createElement(Chat) },
];
