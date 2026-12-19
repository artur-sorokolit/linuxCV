import { describe, expect, it } from 'vitest';
import { allSiteContent, siteContentFor } from './content';
import { buildLocalePages, buildSitePages } from './sitePages';

describe('buildLocalePages', () => {
  const content = siteContentFor('en');
  const pages = buildLocalePages({
    ...content,
    profile: {
      name: 'Jane Doe',
      role: 'Staff Engineer',
      location: 'Lviv, Ukraine',
      shortBio: 'Builds reliable systems.',
      extendedBio: [],
    },
  });

  it('starts with the landing, titled by name and role and described by the short bio', () => {
    expect(pages[0]).toEqual({
      path: '/',
      locale: 'en',
      title: 'Jane Doe - Staff Engineer',
      description: 'Builds reliable systems.',
    });
  });

  it('adds the desktop right after the landing, titled by the name', () => {
    expect(pages[1]).toMatchObject({
      path: '/desktop',
      locale: 'en',
      isDesktop: true,
      title: 'Desktop - Jane Doe',
    });
  });

  it('adds one page per window, titled by the window and the name', () => {
    expect(pages.slice(2).map(({ path, title }) => ({ path, title }))).toEqual([
      { path: '/about', title: 'About Me - Jane Doe' },
      { path: '/experience', title: 'Experience - Jane Doe' },
      { path: '/projects', title: 'Projects - Jane Doe' },
      { path: '/education', title: 'Education - Jane Doe' },
      { path: '/tech', title: 'Tech Stack - Jane Doe' },
      { path: '/contact', title: 'Contact - Jane Doe' },
    ]);
  });

  it('places translated pages under the language prefix with translated titles', () => {
    const ukPages = buildLocalePages(siteContentFor('uk'));
    expect(ukPages[0].path).toBe('/uk/');
    expect(ukPages[1]).toMatchObject({ path: '/uk/desktop', locale: 'uk', isDesktop: true });
    expect(ukPages[2]).toMatchObject({ path: '/uk/about', locale: 'uk', windowId: 'about' });
    expect(ukPages[2].title).toBe('Про мене - Артур Сороколіт');
  });
});

describe('pages of the live CV', () => {
  const pages = buildSitePages(allSiteContent());

  it('publishes every page in English, Ukrainian and Russian', () => {
    expect(pages).toHaveLength(24);
  });

  it.each(pages)('$path keeps its title within what search results display', ({ title }) => {
    expect(title.length).toBeLessThanOrEqual(60);
  });

  it.each(pages)('$path keeps its description within 120-160 characters', ({ description }) => {
    expect(description.length).toBeGreaterThanOrEqual(120);
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it('gives every page its own description', () => {
    expect(new Set(pages.map((page) => page.description)).size).toBe(pages.length);
  });
});
