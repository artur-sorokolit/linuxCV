import { describe, expect, it } from 'vitest';
import { profileData, type ProfileData } from '../../shared/data/profile';
import { buildSitePages } from './sitePages';

const profile: ProfileData = {
  name: 'Jane Doe',
  role: 'Staff Engineer',
  location: 'Lviv, Ukraine',
  shortBio: 'Builds reliable systems.',
  extendedBio: [],
};

describe('buildSitePages', () => {
  const pages = buildSitePages(profile);

  it('starts with the desktop, titled by name and role and described by the short bio', () => {
    expect(pages[0]).toEqual({
      path: '/',
      title: 'Jane Doe - Staff Engineer',
      description: 'Builds reliable systems.',
    });
  });

  it('adds one page per window, titled by the window and the name', () => {
    expect(pages.slice(1).map(({ path, title }) => ({ path, title }))).toEqual([
      { path: '/about', title: 'About Me - Jane Doe' },
      { path: '/experience', title: 'Experience - Jane Doe' },
      { path: '/projects', title: 'Projects - Jane Doe' },
      { path: '/education', title: 'Education - Jane Doe' },
      { path: '/tech', title: 'Tech Stack - Jane Doe' },
      { path: '/contact', title: 'Contact - Jane Doe' },
    ]);
  });
});

describe('pages of the live CV', () => {
  const pages = buildSitePages(profileData);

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
