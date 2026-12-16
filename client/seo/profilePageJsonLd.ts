import type { ContactLinks } from '../../shared/data/contacts';
import type { ProfileData } from '../../shared/data/profile';
import type { TechCategory } from '../../shared/data/techStack';

export interface PersonJsonLd {
  '@type': 'Person';
  name: string;
  jobTitle: string;
  description: string;
  url: string;
  homeLocation: { '@type': 'Place'; name: string };
  sameAs: string[];
  knowsAbout: string[];
}

export interface ProfilePageJsonLd {
  '@context': 'https://schema.org';
  '@type': 'ProfilePage';
  url: string;
  mainEntity: PersonJsonLd;
}

export const buildProfilePageJsonLd = (
  profile: ProfileData,
  contacts: ContactLinks,
  techStack: readonly TechCategory[]
): ProfilePageJsonLd => {
  const pageUrl = new URL('/', contacts.website).href;
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: pageUrl,
    mainEntity: {
      '@type': 'Person',
      name: profile.name,
      jobTitle: profile.role,
      description: profile.shortBio,
      url: pageUrl,
      homeLocation: { '@type': 'Place', name: profile.location },
      sameAs: [contacts.github, contacts.linkedin],
      knowsAbout: [...new Set(techStack.flatMap((category) => category.tags))],
    },
  };
};
