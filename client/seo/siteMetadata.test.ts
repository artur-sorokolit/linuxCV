import { describe, expect, it } from 'vitest';
import type { ProfileData } from '../../shared/data/profile';
import { buildPageMetadata } from './siteMetadata';
import type { SitePage } from './sitePages';

const profile: ProfileData = {
  name: 'Jane Doe',
  role: 'Staff Engineer',
  location: 'Lviv, Ukraine',
  shortBio: 'Builds reliable systems.',
  extendedBio: [],
};

const page: SitePage = {
  path: '/uk/experience',
  locale: 'uk',
  windowId: 'experience',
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
    expect(metadata.url).toBe('https://example.test/uk/experience');
  });

  it('carries the page language', () => {
    expect(metadata.locale).toBe('uk');
  });

  it('links the same page in every language, with English as the default', () => {
    expect(metadata.alternates).toEqual([
      { hreflang: 'en', href: 'https://example.test/experience' },
      { hreflang: 'uk', href: 'https://example.test/uk/experience' },
      { hreflang: 'ru', href: 'https://example.test/ru/experience' },
      { hreflang: 'x-default', href: 'https://example.test/experience' },
    ]);
  });

  it('links the translated home pages from a home page', () => {
    const home = buildPageMetadata(
      { path: '/ru/', locale: 'ru', title: 't', description: 'd' },
      'https://example.test',
      profile
    );
    expect(home.alternates.map(({ href }) => href)).toEqual([
      'https://example.test/',
      'https://example.test/uk/',
      'https://example.test/ru/',
      'https://example.test/',
    ]);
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
