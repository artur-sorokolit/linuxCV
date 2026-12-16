import { describe, expect, it } from 'vitest';
import { contactLinks } from '../../shared/data/contacts';
import { profileData } from '../../shared/data/profile';
import { buildLlmsTxt } from './llmsTxt';
import { buildSitePages } from './sitePages';

describe('buildLlmsTxt', () => {
  const llmsTxt = buildLlmsTxt(profileData, contactLinks, buildSitePages(profileData));

  it('starts with a single top-level heading naming the owner', () => {
    const headings = llmsTxt.match(/^# .+$/gm) ?? [];

    expect(headings).toHaveLength(1);
    expect(headings[0]).toContain(profileData.name);
  });

  it('summarises who the site is about', () => {
    expect(llmsTxt).toContain(profileData.role);
    expect(llmsTxt).toContain(profileData.location);
  });

  it('links every page and contact channel as absolute Markdown links', () => {
    expect(llmsTxt).toContain(
      `[${buildSitePages(profileData)[1].title}](${contactLinks.website}about)`
    );
    expect(llmsTxt).toContain(`(${contactLinks.github})`);
    expect(llmsTxt).toContain(`(${contactLinks.linkedin})`);
    expect(llmsTxt).toContain(contactLinks.email.replace('mailto:', ''));
  });
});
