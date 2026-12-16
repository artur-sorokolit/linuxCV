import type { ContactLinks } from '../../shared/data/contacts';
import type { ProfileData } from '../../shared/data/profile';
import type { SitePage } from './sitePages';

export const buildLlmsTxt = (
  profile: ProfileData,
  contacts: ContactLinks,
  pages: readonly SitePage[]
): string =>
  [
    `# ${profile.name}`,
    `> ${profile.role} based in ${profile.location}. ${profile.shortBio}`,
    '',
    '## Pages',
    ...pages.map(
      (page) =>
        `- [${page.title}](${new URL(page.path, contacts.website).href}): ${page.description}`
    ),
    '',
    '## Contact',
    `- [Email](${contacts.email})`,
    `- [GitHub](${contacts.github})`,
    `- [LinkedIn](${contacts.linkedin})`,
    '',
  ].join('\n');
