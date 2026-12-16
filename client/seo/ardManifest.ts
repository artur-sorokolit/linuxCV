import type { ContactLinks } from '../../shared/data/contacts';
import type { ProfileData } from '../../shared/data/profile';

export const buildArdManifest = (profile: ProfileData, contacts: ContactLinks): string => {
  const siteUrl = new URL('/', contacts.website).href;
  const host = new URL(contacts.website).hostname;

  return `${JSON.stringify(
    {
      specVersion: '0.91',
      entries: [
        {
          identifier: `urn:air:${host}:portfolio-assistant`,
          displayName: `${profile.name} Portfolio Assistant`,
          type: 'application/agent-card+json',
          description: `AI assistant embedded in the ${profile.name} portfolio that answers questions about his experience, skills, projects and education.`,
          capabilities: ['PortfolioChat', 'CVLookup', 'ProjectLookup'],
          representativeQueries: [
            `What does ${profile.name} do?`,
            `What is ${profile.name}'s experience with React and TypeScript?`,
            `How can I contact ${profile.name}?`,
          ],
          data: {
            name: `${profile.name} Portfolio Assistant`,
            description: `Conversational assistant answering questions about ${profile.role} work, skills and projects.`,
            url: siteUrl,
            provider: {
              name: profile.name,
              url: siteUrl,
            },
            capabilities: ['PortfolioChat', 'CVLookup', 'ProjectLookup'],
          },
        },
      ],
    },
    null,
    2
  )}\n`;
};
