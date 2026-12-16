import { educationDegree } from '../../shared/data/education';
import type { ProfileData } from '../../shared/data/profile';
import { windowTitles } from '../src/config/windowTitles';
import {
  pathForWindow,
  routedWindowIds,
  type RoutedWindowId,
} from '../src/core/routing/windowRoutes';

export interface SitePage {
  path: string;
  title: string;
  description: string;
}

const windowDescriptions = (profile: ProfileData): Record<RoutedWindowId, string> => ({
  about: `${profile.name}, ${profile.role} based in ${profile.location}. Background, focus areas and how I build products end to end.`,
  experience: `Work history of ${profile.name}: team leadership, agentic model evaluation, an enterprise CTRM platform and contract full-stack work since 2023.`,
  projects: `Projects by ${profile.name}: this linuxCV desktop, the Graintrack CTRM platform, Telegram games and agentic model evaluation, with stacks and results.`,
  education: `Education of ${profile.name}: ${educationDegree.title}, ${educationDegree.graduationYear}, plus courses in Python, TypeScript, React and Node.js.`,
  tech: `Tech stack of ${profile.name}: React, TypeScript, Next.js, Node.js, Python, Django, PostgreSQL, Docker, Playwright and AI-assisted development.`,
  contact: `Contact ${profile.name}, ${profile.role}, by email, GitHub or LinkedIn. Open to new opportunities and project discussions.`,
});

export const buildSitePages = (profile: ProfileData): SitePage[] => [
  { path: '/', title: `${profile.name} - ${profile.role}`, description: profile.shortBio },
  ...routedWindowIds.map((id) => ({
    path: pathForWindow(id),
    title: `${windowTitles[id]} - ${profile.name}`,
    description: windowDescriptions(profile)[id],
  })),
];
