import { profileData } from '../../shared/data/profile';
import { buildSitePages } from './sitePages';

export const sitePaths: readonly string[] = buildSitePages(profileData).map((page) => page.path);
