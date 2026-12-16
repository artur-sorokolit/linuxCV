import { describe, expect, it } from 'vitest';
import type { ProfileData } from '../../shared/data/profile';
import { buildPageMetadata } from './siteMetadata';

const profile: ProfileData = {
  name: 'Jane Doe',
  role: 'Staff Engineer',
  location: 'Lviv, Ukraine',
  shortBio: 'Builds reliable systems.',
  extendedBio: [],
};

const page = {
  path: '/experience',
  title: 'Experience - Jane Doe',
  description: 'Work history of Jane Doe.',
};

describe('buildPageMetadata', () => {
  const metadata = buildPageMetadata(page, 'https://example.test', profile);

  it('takes the title and description from the page', () => {
    expect(metadata.title).toBe('Experience - Jane Doe');
    expect(metadata.description).toBe('Work history of Jane Doe.');
  });

  it('uses the absolute address of the page as its canonical address', () => {
    expect(metadata.url).toBe('https://example.test/experience');
  });

  it('shares one preview image across pages, described by name and role', () => {
    expect(metadata.image).toEqual({
      url: 'https://example.test/og-image.jpg',
      width: 1200,
      height: 630,
      alt: 'Jane Doe, Staff Engineer',
    });
  });
});
