import { describe, expect, it } from 'vitest';
import { contactLinks } from '../../shared/data/contacts';
import { siteContentFor } from './content';
import { buildArdManifest } from './ardManifest';

const profileData = siteContentFor('en').profile;

describe('buildArdManifest', () => {
  const manifest = JSON.parse(buildArdManifest(profileData, contactLinks));

  it('publishes an entries array of ARD entries', () => {
    expect(Array.isArray(manifest.entries)).toBe(true);
    expect(manifest.entries.length).toBeGreaterThan(0);
  });

  it('anchors every identifier to the site publisher domain', () => {
    manifest.entries.forEach((entry: { identifier: string }) => {
      expect(entry.identifier).toMatch(/^urn:air:artur-sorokolit\.uk:[a-z0-9./-]+$/);
    });
  });

  it('gives every entry a name, a standard media type and exactly one location', () => {
    manifest.entries.forEach((entry: Record<string, unknown>) => {
      expect(typeof entry.displayName).toBe('string');
      expect(entry.type).toBe('application/agent-card+json');
      expect('url' in entry !== 'data' in entry).toBe(true);
      expect(entry.data).toEqual(expect.any(Object));
    });
  });

  it('provides two to five representative queries per entry', () => {
    manifest.entries.forEach((entry: { representativeQueries: unknown }) => {
      expect(Array.isArray(entry.representativeQueries)).toBe(true);
      expect((entry.representativeQueries as unknown[]).length).toBeGreaterThanOrEqual(2);
      expect((entry.representativeQueries as unknown[]).length).toBeLessThanOrEqual(5);
      expect(
        (entry.representativeQueries as unknown[]).every((query) => typeof query === 'string')
      ).toBe(true);
    });
  });
});
