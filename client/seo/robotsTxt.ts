const PRODUCTION_BRANCH = 'main';

export const isProductionBuild = (env: Record<string, string | undefined>): boolean =>
  env.CF_PAGES_BRANCH === undefined || env.CF_PAGES_BRANCH === PRODUCTION_BRANCH;

export const buildRobotsTxt = (siteUrl: string, indexable = true): string =>
  indexable
    ? [
        'User-agent: *',
        'Allow: /',
        '',
        `Sitemap: ${new URL('/sitemap.xml', siteUrl).href}`,
        '',
      ].join('\n')
    : 'User-agent: *\nDisallow: /\n';
