import type { ContactLinks } from '../../shared/data/contacts';
import type { ProfileData } from '../../shared/data/profile';
import type { TechCategory } from '../../shared/data/techStack';

export interface PersonJsonLd {
  '@type': 'Person';
  '@id': string;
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

const buildPerson = (
  profile: ProfileData,
  contacts: ContactLinks,
  techStack: readonly TechCategory[]
): PersonJsonLd => {
  const pageUrl = new URL('/', contacts.website).href;
  return {
    '@type': 'Person',
    '@id': `${pageUrl}#person`,
    name: profile.name,
    jobTitle: profile.role,
    description: profile.shortBio,
    url: pageUrl,
    homeLocation: { '@type': 'Place', name: profile.location },
    sameAs: [contacts.github, contacts.linkedin],
    knowsAbout: [...new Set(techStack.flatMap((category) => category.tags))],
  };
};

export const buildProfilePageJsonLd = (
  profile: ProfileData,
  contacts: ContactLinks,
  techStack: readonly TechCategory[]
): ProfilePageJsonLd => {
  const mainEntity = buildPerson(profile, contacts, techStack);
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: mainEntity.url,
    mainEntity,
  };
};

export const buildPersonJsonLd = (
  profile: ProfileData,
  contacts: ContactLinks,
  techStack: readonly TechCategory[]
): PersonJsonLd & { '@context': 'https://schema.org' } => ({
  '@context': 'https://schema.org',
  ...buildPerson(profile, contacts, techStack),
});
