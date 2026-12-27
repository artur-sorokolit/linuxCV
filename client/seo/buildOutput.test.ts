import { access, mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { contactLinks } from '../../shared/data/contacts';
import { localeTags } from '../../shared/data/locales';
import { LINKS } from '../src/shared/constants/links';
import { desktopPath, routedWindowIds, pathForWindow } from '../src/core/routing/windowRoutes';
import { allSiteContent } from './content';
import { fileNameForPath } from './pageHtml';
import { buildRobotsTxt } from './robotsTxt';
import { buildPageMetadata } from './siteMetadata';
import { buildSitePages } from './sitePages';
import { buildSitemapXml, sitemapEntriesFor } from './sitemapXml';

const clientRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const content = allSiteContent();
const profileData = content.en.profile;
const sitePages = buildSitePages(content);
const profileFor = (page: { locale: keyof typeof content }) => content[page.locale].profile;
const liveMetadata = buildPageMetadata(sitePages[0], contactLinks.website, profileData);

type HeaderRules = Record<string, Record<string, string>>;

const parseHeaderRules = (headersFile: string): HeaderRules =>
  headersFile
    .split('\n')
    .filter((line) => line.trim() !== '')
    .reduce<{ rules: HeaderRules; currentPath: string }>(
      ({ rules, currentPath }, line) => {
        if (!line.startsWith(' ')) {
          return { rules: { ...rules, [line.trim()]: {} }, currentPath: line.trim() };
        }
        const [name, ...valueParts] = line.trim().split(':');
        const header = { [name.trim()]: valueParts.join(':').trim() };
        return {
          rules: { ...rules, [currentPath]: { ...rules[currentPath], ...header } },
          currentPath,
        };
      },
      { rules: {}, currentPath: '' }
    ).rules;

describe('production build', () => {
  let outDir = '';
  const readOutput = (fileName: string) => readFile(path.join(outDir, fileName), 'utf8');

  beforeAll(async () => {
    outDir = await mkdtemp(path.join(tmpdir(), 'linuxcv-build-'));
    vi.stubEnv('NODE_ENV', 'production');
    await build({ root: clientRoot, logLevel: 'silent', build: { outDir, emptyOutDir: true } });
    vi.unstubAllEnvs();
  }, 60_000);

  afterAll(() => rm(outDir, { recursive: true, force: true }));

  it('serves robots.txt for the live site', async () => {
    expect(await readOutput('robots.txt')).toBe(buildRobotsTxt(contactLinks.website));
  });

  it('serves a sitemap listing every site page', async () => {
    expect(await readOutput('sitemap.xml')).toBe(
      buildSitemapXml(sitemapEntriesFor(sitePages, contactLinks.website))
    );
  });

  it('serves an llms.txt Markdown summary', async () => {
    const llmsTxt = await readOutput('llms.txt');
    expect(llmsTxt).toMatch(/^# /);
    expect(llmsTxt).toContain('](https://');
  });

  it('serves a valid ARD manifest at the well-known path', async () => {
    const manifest = JSON.parse(await readOutput('.well-known/ard.json'));
    expect(Array.isArray(manifest.entries)).toBe(true);
    expect(manifest.entries[0].identifier).toMatch(/^urn:air:/);
  });

  it('ships a top-level 404 page so unknown addresses answer 404 instead of the landing', async () => {
    const notFoundPage = await readOutput('404.html');
    expect(notFoundPage).toMatch(/<title>[^<]+<\/title>/);
    expect(notFoundPage).toContain('href="/desktop"');
    expect(notFoundPage).not.toContain('<script');
  });

  it.each([
    ['uk', '/uk/desktop', 'Артур Сороколіт'],
    ['ru', '/ru/desktop', 'Артур Сороколит'],
  ])(
    'answers unknown %s addresses with a 404 page in that language',
    async (locale, home, name) => {
      const notFoundPage = await readOutput(`${locale}/404.html`);
      expect(notFoundPage).toContain(`<html lang="${locale}">`);
      expect(notFoundPage).toMatch(new RegExp(`<title>404 [^<]+ \\| ${name}</title>`));
      expect(notFoundPage).toContain(`href="${home}"`);
      expect(notFoundPage).not.toContain('<script');
    }
  );

  it('caches fingerprinted assets for a year', async () => {
    const rules = parseHeaderRules(await readOutput('_headers'));
    expect(rules['/assets/*']).toEqual({
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
  });

  it('sends security headers on every page without overriding the default cache policy', async () => {
    const rules = parseHeaderRules(await readOutput('_headers'));
    expect(rules['/*']).toEqual({
      'Strict-Transport-Security': 'max-age=31536000',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy':
        "img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    });
  });

  it('ships one title and the canonical address generated from the CV data', async () => {
    const indexHtml = await readOutput('index.html');
    expect(indexHtml.match(/<title>/g)).toHaveLength(1);
    expect(indexHtml).toContain(`<title>${liveMetadata.title}</title>`);
    expect(indexHtml).toContain(`<link rel="canonical" href="${liveMetadata.url}"`);
  });

  it('keeps the charset declaration within the first 1024 bytes', async () => {
    const charsetPosition = (await readOutput('index.html')).indexOf('<meta charset="UTF-8"');
    expect(charsetPosition).toBeGreaterThanOrEqual(0);
    expect(charsetPosition).toBeLessThan(1024);
  });

  it('ships the preview image the link preview points at', async () => {
    const imagePath = path.join(outDir, new URL(liveMetadata.image.url).pathname);
    await expect(access(imagePath)).resolves.toBeUndefined();
  });

  it('embeds structured data describing a profile page', async () => {
    const indexHtml = await readOutput('index.html');
    const [, jsonLd = ''] =
      indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) ?? [];
    expect(JSON.parse(jsonLd)).toMatchObject({
      '@type': 'ProfilePage',
      mainEntity: { '@type': 'Person', name: profileData.name },
    });
  });

  it('keeps every raster image in the build under 200 KB', async () => {
    const assetNames = await readdir(path.join(outDir, 'assets'));
    const rasterImages = await Promise.all(
      assetNames
        .filter((name) => /\.(png|jpe?g|webp|avif)$/.test(name))
        .map(async (name) => ({ name, size: (await stat(path.join(outDir, 'assets', name))).size }))
    );
    expect(rasterImages.filter(({ size }) => size > 200 * 1024)).toEqual([]);
  });

  it('serves fonts from the site itself instead of a render-blocking Google Fonts chain', async () => {
    const assetNames = await readdir(path.join(outDir, 'assets'));
    const stylesheets = await Promise.all(
      assetNames.filter((name) => name.endsWith('.css')).map((name) => readOutput(`assets/${name}`))
    );
    expect(stylesheets.join('')).not.toContain('fonts.googleapis.com');
    expect(assetNames.some((name) => name.endsWith('.woff2'))).toBe(true);
  });

  it('keeps the entry script within a 110 KB gzip budget', async () => {
    const [, entryScript = ''] =
      (await readOutput('index.html')).match(/<script type="module" crossorigin src="\/([^"]+)"/) ??
      [];
    const entryBytes = await readFile(path.join(outDir, entryScript));
    expect(gzipSync(entryBytes).length).toBeLessThanOrEqual(110 * 1024);
  });

  it.each(sitePages)('prerenders $path with its own title and canonical address', async (page) => {
    const html = await readOutput(fileNameForPath(page.path));
    const metadata = buildPageMetadata(page, contactLinks.website, profileFor(page));
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain(`<title>${metadata.title}</title>`);
    expect(html).toContain(`<link rel="canonical" href="${metadata.url}">`);
  });

  it('prerenders the open window content so crawlers read it without JavaScript', async () => {
    expect(await readOutput('about.html')).toContain(content.en.desktop.about.summary);
    expect(await readOutput('experience.html')).toContain(content.en.desktop.experience[2].summary);
    expect(await readOutput('education.html')).toContain(content.en.desktop.education.school);
  });

  it.each(sitePages)('declares the language of $path and links its translations', async (page) => {
    const html = await readOutput(fileNameForPath(page.path));
    expect(html).toContain(`<html lang="${page.locale}"`);
    expect(html).toContain('hreflang="x-default"');
    expect(html.match(/<link rel="alternate" hreflang=/g)).toHaveLength(4);
  });

  it.each(['en', 'uk', 'ru'] as const)(
    'introduces Artur with his role and key numbers in the %s About window',
    async (locale) => {
      const html = await readOutput(fileNameForPath(pathForWindow('about', locale)));
      const [aboutWindow = ''] = html.match(/<article class="about-me[\s\S]*?<\/article>/) ?? [];
      const { profile, desktop } = content[locale];
      expect(textOf(aboutWindow)).toContain(profile.name);
      expect(textOf(aboutWindow)).toContain(profile.role);
      desktop.about.facts.forEach(({ value, label }) => {
        expect(aboutWindow).toContain(value);
        expect(textOf(aboutWindow)).toContain(label.replaceAll('<', '&lt;'));
      });
    }
  );

  it('prerenders translated windows in their own language', async () => {
    expect(await readOutput('uk/about.html')).toContain(content.uk.desktop.about.summary);
    expect(await readOutput('ru/experience.html')).toContain(
      content.ru.desktop.experience[0].summary
    );
  });

  it('spells the name in Cyrillic on translated pages so it can be found that way', async () => {
    const ukDesktop = await readOutput('uk/desktop.html');
    const [, heading = ''] = ukDesktop.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? [];
    expect(heading).toContain('Артур Сороколіт');
    expect(await readOutput('ru/desktop.html')).toContain('Артур Сороколит');
  });

  it.each(['uk/index.html', 'ru/about.html'])(
    'preloads the translation scripts of %s so they arrive with the entry script',
    async (fileName) => {
      const html = await readOutput(fileName);
      const preloads = [...html.matchAll(/<link rel="modulepreload"[^>]*href="\/([^"]+)"/g)].map(
        ([, file]) => file
      );
      const locale = fileName.split('/')[0];
      expect(preloads.filter((file) => file.startsWith(`assets/${locale}-`))).toHaveLength(2);
      await Promise.all(
        preloads.map((file) => expect(access(path.join(outDir, file))).resolves.toBeUndefined())
      );
    }
  );

  it.each([
    ['index.html', ['jetbrains-mono-latin', 'space-grotesk-latin']],
    ['experience.html', ['inter-latin', 'jetbrains-mono-latin', 'space-grotesk-latin']],
    [
      'uk/index.html',
      ['inter-cyrillic', 'jetbrains-mono-cyrillic', 'jetbrains-mono-latin', 'space-grotesk-latin'],
    ],
  ])('asks for the fonts of the first screen of %s right away', async (fileName, fonts) => {
    const html = await readOutput(fileName);
    const files = [
      ...html.matchAll(
        /<link rel="preload" as="font" type="font\/woff2" crossorigin="" href="\/([^"]+)"/g
      ),
    ].map(([, file]) => file);

    expect(files.map((file) => file.replace(/^assets\/(.*)-wght-normal-.*$/, '$1')).sort()).toEqual(
      fonts
    );
    await Promise.all(
      files.map((file) => expect(access(path.join(outDir, file))).resolves.toBeUndefined())
    );
  });

  it('keeps translation scripts off the English pages', async () => {
    expect(await readOutput('index.html')).not.toMatch(/modulepreload[^>]*(uk|ru)-/);
  });

  it('links the windows of a translated desktop inside its language', async () => {
    const ukDesktop = await readOutput('uk/desktop.html');
    routedWindowIds.forEach((id) =>
      expect(ukDesktop).toContain(`href="${pathForWindow(id, 'uk')}"`)
    );
  });

  it('uses locale tags that browsers and search engines understand', () => {
    expect(Object.values(localeTags)).toEqual(['en-GB', 'uk-UA', 'ru-RU']);
  });

  it('links every window from the desktop with a crawlable address', async () => {
    const desktop = await readOutput('desktop.html');
    routedWindowIds.forEach((id) => expect(desktop).toContain(`href="${pathForWindow(id)}"`));
  });

  it('marks the desktop as the main landmark', async () => {
    expect(await readOutput('desktop.html')).toContain('<main class="desktop');
  });

  it.each(sitePages)('$path only references assets that exist in the build', async (page) => {
    const html = await readOutput(fileNameForPath(page.path));
    const assetPaths = [...html.matchAll(/\/assets\/[^"'\s,)]+/g)].map(([assetPath]) => assetPath);
    const missing = await Promise.all(
      assetPaths.map((assetPath) =>
        access(path.join(outDir, assetPath)).then(
          () => null,
          () => assetPath
        )
      )
    );
    expect(assetPaths.length).toBeGreaterThan(0);
    expect(missing.filter(Boolean)).toEqual([]);
  });

  const structuredData = (html: string) => {
    const [, jsonLd = '{}'] =
      html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) ?? [];
    return JSON.parse(jsonLd) as Record<string, unknown>;
  };

  const textOf = (html: string) =>
    html
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  it.each(sitePages.filter((page) => page.windowId))(
    'describes Artur as a Person with his profiles on $path',
    async (page) => {
      expect(structuredData(await readOutput(fileNameForPath(page.path)))).toMatchObject({
        '@type': 'Person',
        name: profileFor(page).name,
        jobTitle: profileFor(page).role,
        url: contactLinks.website,
        sameAs: [contactLinks.github, contactLinks.linkedin],
      });
    }
  );

  it.each(sitePages)('gives $path exactly one h1', async (page) => {
    const html = await readOutput(fileNameForPath(page.path));
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
  });

  it.each(sitePages)('opens the heading outline of $path with its h1', async (page) => {
    const html = await readOutput(fileNameForPath(page.path));
    expect(html.match(/<h[1-6][\s>]/)?.[0]).toMatch(/^<h1/);
  });

  it('headlines the desktop page with the name, the role and the stack', async () => {
    const html = await readOutput('desktop.html');
    const [, heading = ''] = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? [];
    expect(textOf(heading)).toContain(profileData.name);
    expect(textOf(heading)).toContain(profileData.role);
    expect(textOf(html)).toContain(content.en.desktop.terminal.stack);
  });

  it.each(sitePages.filter((page) => page.windowId || page.isDesktop))(
    'offers the CV file on the desktop of $path',
    async (page) => {
      expect(await readOutput(fileNameForPath(page.path))).toContain(`href="${LINKS.cv}"`);
    }
  );

  it.each(sitePages.filter(({ windowId }) => windowId === 'about' || windowId === 'contact'))(
    'links GitHub and LinkedIn from the footer of $path',
    async (page) => {
      const html = await readOutput(fileNameForPath(page.path));
      const [footer = ''] = html.match(/<footer[\s\S]*?<\/footer>/) ?? [];
      [contactLinks.github, contactLinks.linkedin].forEach((href) =>
        expect(footer).toContain(`href="${href}"`)
      );
    }
  );

  it.each(sitePages.filter((page) => !page.windowId && !page.isDesktop))(
    'links GitHub, LinkedIn, the CV and the desktop from the landing $path',
    async (page) => {
      const html = await readOutput(fileNameForPath(page.path));
      [contactLinks.github, contactLinks.linkedin, LINKS.cv, desktopPath(page.locale)].forEach(
        (href) => expect(html).toContain(`href="${href}"`)
      );
    }
  );

  it('makes the landing the main page, with the typed headline in its h1', async () => {
    const html = await readOutput('index.html');
    const [, heading = ''] = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) ?? [];
    expect(html).toContain('class="landing"');
    const headingText = [...heading.matchAll(/>([^<]+)</g)].map(([, text]) => text).join('');
    expect(headingText).toContain('full-stack engineer');
  });

  it('ships the CV the desktop offers for download', async () => {
    const cv = await readFile(path.join(outDir, LINKS.cv));
    expect(cv.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it.each(sitePages)('greets the visitor with the startx screen on $path', async (page) => {
    const html = await readOutput(fileNameForPath(page.path));
    const [screen = ''] =
      html.match(/<div class="startx" aria-hidden="true">[\s\S]*?<\/div>/) ?? [];
    expect(textOf(screen)).toContain('~/artur-sorokolit.uk $ startx');
    expect(textOf(screen)).toContain('welcome, visitor');
    expect(html.indexOf('class="startx"')).toBeGreaterThan(html.indexOf('<div id="root">'));
  });

  it('shows the startx screen only once per browser session', async () => {
    let visitedPath = '/desktop';
    const html = await readOutput('index.html');
    const [, script = ''] = html.match(/<script>([^<]*startx[^<]*)<\/script>/) ?? [];
    const stored = new Map<string, string>();
    const sessionStorage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
    };
    const visit = () => {
      const classes = new Set<string>();
      const document = {
        documentElement: { classList: { add: (name: string) => classes.add(name) } },
      };
      new Function('document', 'sessionStorage', 'location', script)(document, sessionStorage, {
        pathname: visitedPath,
      });
      return classes;
    };

    visitedPath = '/desktop';
    expect(visit().has('startx-seen')).toBe(false);
    expect(visit().has('startx-seen')).toBe(true);
  });

  it('hides the prerendered desktop on phones until the app replaces it', async () => {
    const html = await readOutput('experience.html');
    expect(html).toContain(
      '(scripting:enabled){html:not(.landing-page,.app-ready) #root{visibility:hidden}}'
    );
  });

  it('plays the landing loader once per browser session', async () => {
    const html = await readOutput('index.html');
    const [, script = ''] = html.match(/<script>([^<]*startx[^<]*)<\/script>/) ?? [];
    const stored = new Map<string, string>();
    const sessionStorage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
    };
    const visit = () => {
      const classes = new Set<string>();
      const document = {
        documentElement: { classList: { add: (name: string) => classes.add(name) } },
      };
      new Function('document', 'sessionStorage', 'location', script)(document, sessionStorage, {
        pathname: '/',
      });
      return classes;
    };

    expect(html).toContain('class="landing-loader"');
    const firstVisit = visit();
    expect(firstVisit.has('landing-page')).toBe(true);
    expect(firstVisit.has('landing-intro-seen')).toBe(false);
    expect(visit().has('landing-intro-seen')).toBe(true);
  });

  it.each(['/', '/uk/', '/ru'])('skips the startx screen on the landing %s', async (landing) => {
    const html = await readOutput('index.html');
    const [, script = ''] = html.match(/<script>([^<]*startx[^<]*)<\/script>/) ?? [];
    const classes = new Set<string>();
    const document = {
      documentElement: { classList: { add: (name: string) => classes.add(name) } },
    };
    const sessionStorage = { getItem: () => null, setItem: () => undefined };
    new Function('document', 'sessionStorage', 'location', script)(document, sessionStorage, {
      pathname: landing,
    });
    expect(classes.has('startx-seen')).toBe(true);
  });
});
