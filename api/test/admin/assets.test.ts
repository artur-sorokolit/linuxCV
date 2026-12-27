import { describe, expect, it } from 'vitest';
import { adminRequest } from './adminRequest';

const PAGES = ['/applications', '/sessions', '/claude', '/settings'];

const assetPathsIn = (text: string): string[] =>
  [...text.matchAll(/["'(](\/assets\/[^"')]+)["')]/g)].map(([, path]) => path);

const pageAssets = async (path: string) => assetPathsIn(await (await adminRequest(path)).text());

describe('admin styles, scripts and fonts', () => {
  it.each(PAGES)('serves everything that %s links to', async (path) => {
    const paths = await pageAssets(path);

    expect(paths.some((asset) => asset.endsWith('.css'))).toBe(true);
    for (const asset of paths) {
      const response = await adminRequest(asset);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toMatch(/^text\/(javascript|css)/);
    }
  });

  it('opens pages in the standards mode of the browser', async () => {
    expect(await (await adminRequest('/settings')).text()).toMatch(/^<!doctype html>/i);
  });

  it('serves the fonts that the styles ask for', async () => {
    const [stylesheet] = await pageAssets('/settings');
    const fonts = assetPathsIn(await (await adminRequest(stylesheet)).text());

    expect(fonts.length).toBeGreaterThan(0);
    for (const font of fonts) {
      const response = await adminRequest(font);
      const signature = new TextDecoder().decode((await response.arrayBuffer()).slice(0, 4));
      expect(response.headers.get('content-type')).toBe('font/woff2');
      expect(signature).toBe('wOF2');
    }
  });

  it('talks to its own server only', async () => {
    const policy = (await adminRequest('/applications')).headers.get('content-security-policy');

    for (const directive of ['script-src', 'style-src', 'font-src', 'connect-src']) {
      expect(policy).toContain(`${directive} 'self'`);
    }
  });

  it('lets the browser keep assets but never pages', async () => {
    const [stylesheet] = await pageAssets('/settings');

    expect((await adminRequest('/settings')).headers.get('cache-control')).toBe('no-store');
    expect((await adminRequest(stylesheet)).headers.get('cache-control')).toBe(
      'private, max-age=31536000, immutable'
    );
  });

  it('never lets the browser keep a missing asset', async () => {
    const response = await adminRequest('/assets/other.js');

    expect(response.status).toBe(404);
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('asks for a sign-in before it serves an asset', async () => {
    const [stylesheet] = await pageAssets('/settings');

    expect((await adminRequest(stylesheet, { token: null })).status).toBe(403);
  });
});
