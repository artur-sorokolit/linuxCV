import type { ProfileData } from '../../shared/data/profile';
import type { SitePage } from './sitePages';

export interface SiteMetadata {
  title: string;
  description: string;
  url: string;
  image: { url: string; width: number; height: number; alt: string };
}

export const buildPageMetadata = (
  page: SitePage,
  siteUrl: string,
  profile: ProfileData
): SiteMetadata => ({
  title: page.title,
  description: page.description,
  url: new URL(page.path, siteUrl).href,
  image: {
    url: new URL('/og-image.jpg', siteUrl).href,
    width: 1200,
    height: 630,
    alt: `${profile.name}, ${profile.role}`,
  },
});
