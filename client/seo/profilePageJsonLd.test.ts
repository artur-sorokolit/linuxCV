import { describe, expect, it } from 'vitest';
import type { ContactLinks } from '../../shared/data/contacts';
import type { ProfileData } from '../../shared/data/profile';
import type { TechCategory } from '../../shared/data/techStack';
import { buildPersonJsonLd, buildProfilePageJsonLd } from './profilePageJsonLd';

const profile: ProfileData = {
  name: 'Jane Doe',
  role: 'Staff Engineer',
  location: 'Lviv, Ukraine',
  shortBio: 'Builds reliable systems.',
  extendedBio: [],
};

const contacts: ContactLinks = {
  email: 'mailto:jane@example.test',
  github: 'https://github.com/jane',
  linkedin: 'https://www.linkedin.com/in/jane/',
  website: 'https://example.test',
};

const techStack: TechCategory[] = [
  { id: 'frontend', title: 'Frontend', color: '#000', tags: ['React', 'TypeScript'] },
  { id: 'backend', title: 'Backend', color: '#fff', tags: ['TypeScript', 'Node.js'] },
];

describe('buildProfilePageJsonLd', () => {
  const jsonLd = buildProfilePageJsonLd(profile, contacts, techStack);

  it('describes the site as a profile page about one person', () => {
    expect(jsonLd).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: 'https://example.test/',
      mainEntity: { '@type': 'Person' },
    });
  });

  it('states only facts taken from the CV data', () => {
    expect(jsonLd.mainEntity).toEqual({
      '@type': 'Person',
      '@id': 'https://example.test/#person',
      name: 'Jane Doe',
      jobTitle: 'Staff Engineer',
      description: 'Builds reliable systems.',
      url: 'https://example.test/',
      homeLocation: { '@type': 'Place', name: 'Lviv, Ukraine' },
      sameAs: ['https://github.com/jane', 'https://www.linkedin.com/in/jane/'],
      knowsAbout: ['React', 'TypeScript', 'Node.js'],
    });
  });

  it('never publishes the email address', () => {
    expect(JSON.stringify(jsonLd)).not.toContain('jane@example.test');
  });
});

describe('buildPersonJsonLd', () => {
  const jsonLd = buildPersonJsonLd(profile, contacts, techStack);

  it('describes the same person as the profile page on every other page', () => {
    expect(jsonLd).toEqual({
      '@context': 'https://schema.org',
      ...buildProfilePageJsonLd(profile, contacts, techStack).mainEntity,
    });
  });

  it('links the person to their GitHub and LinkedIn profiles', () => {
    expect(jsonLd).toMatchObject({
      '@type': 'Person',
      name: 'Jane Doe',
      jobTitle: 'Staff Engineer',
      url: 'https://example.test/',
      sameAs: ['https://github.com/jane', 'https://www.linkedin.com/in/jane/'],
    });
  });
});
