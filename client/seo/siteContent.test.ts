import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { locales } from '../../shared/data/locales';
import { loadSiteContent, type SiteFacts } from '../../shared/data/siteContent';
import { nodeContentSource } from '../../shared/data/nodeContentSource';

const facts: SiteFacts = {
  experience: [
    { slug: 'lead', start: '2026-08', tags: ['Leadership'] },
    { slug: 'engineer', start: '2025-08', end: '2026-07', tags: ['React'] },
  ],
  projects: [{ id: 'desk', tags: ['React'], demoUrl: 'https://example.test/', cardType: 'wide' }],
  education: { graduationYear: 2026, courses: [{ name: 'Python', level: 'advanced' }] },
  techStack: [{ id: 'frontend', color: '#000', tags: ['React'] }],
};

const englishFiles: Record<string, string> = {
  'profile/en.md': `---
name: Jane Doe
role: Staff Engineer
location: Lviv
shortBio: Builds reliable systems.
---

First paragraph
spread over two lines.

Second paragraph.
`,
  'experience/lead/en.md': `---
title: Team Lead
company: Acme
highlights:
  - Led the team.
---

Leads a team of six.
`,
  'experience/engineer/en.md': `---
title: Engineer
company: Initech
highlights:
  - Built the grid.
---

Built things.
`,
  'projects/desk/en.md': `---
title: Desk
subtitle: A desktop
role: Author
highlights:
  - Windows that drag.
---

A desktop in the browser.
`,
  'education/en.md': `---
degree:
  title: BSc Cybersecurity
  institution: KAI
  department: Security
  specialization: Protection
---
`,
  'tech-stack/en.md': `---
categories:
  frontend: Frontend
---
`,
};

const sourceOf = (files: Record<string, string>) => ({
  read: (relativePath: string) => {
    const file = files[relativePath];
    if (file === undefined) {
      throw new Error(`ENOENT: ${relativePath}`);
    }
    return file;
  },
  parseYaml: parse,
});

const load = (files = englishFiles) => loadSiteContent('en', sourceOf(files), facts);

describe('site content', () => {
  it('reads the profile and splits the body into bio paragraphs', () => {
    expect(load().profile).toEqual({
      name: 'Jane Doe',
      role: 'Staff Engineer',
      location: 'Lviv',
      shortBio: 'Builds reliable systems.',
      extendedBio: ['First paragraph spread over two lines.', 'Second paragraph.'],
    });
  });

  it('joins each position with its text in the order the facts list them', () => {
    expect(load().experience).toEqual([
      {
        id: 1,
        slug: 'lead',
        company: 'Acme',
        period: 'Aug 2026 - Present',
        title: 'Team Lead',
        description: 'Leads a team of six.',
        highlights: ['Led the team.'],
        tags: ['Leadership'],
      },
      expect.objectContaining({ id: 2, slug: 'engineer', period: 'Aug 2025 - Jul 2026' }),
    ]);
  });

  it('writes periods in the language of the page', () => {
    const files = Object.fromEntries(
      Object.entries(englishFiles).map(([name, text]) => [name.replace('/en.md', '/uk.md'), text])
    );
    const content = loadSiteContent('uk', sourceOf(files), facts);
    expect(content.experience.map((item) => item.period)).toEqual([
      'Серпень 2026 - дотепер',
      'Серпень 2025 - Липень 2026',
    ]);
  });

  it('keeps project links and stack next to the translated text', () => {
    expect(load().projects).toEqual([
      {
        id: 'desk',
        title: 'Desk',
        subtitle: 'A desktop',
        role: 'Author',
        description: 'A desktop in the browser.',
        highlights: ['Windows that drag.'],
        tags: ['React'],
        demoUrl: 'https://example.test/',
        cardType: 'wide',
      },
    ]);
  });

  it('adds the graduation year and category colours from the facts', () => {
    const content = load();
    expect(content.education.degree).toMatchObject({
      title: 'BSc Cybersecurity',
      graduationYear: 2026,
    });
    expect(content.education.courses).toEqual([{ name: 'Python', level: 'advanced' }]);
    expect(content.techStack).toEqual([
      { id: 'frontend', title: 'Frontend', color: '#000', tags: ['React'] },
    ]);
  });

  it('names the file when a translation is missing', () => {
    const files = Object.fromEntries(
      Object.entries(englishFiles).filter(([file]) => file !== 'projects/desk/en.md')
    );
    expect(() => load(files)).toThrow('projects/desk/en.md');
  });

  it('names the file and the field when a required text is missing', () => {
    const files = {
      ...englishFiles,
      'experience/lead/en.md': englishFiles['experience/lead/en.md'].replace('company: Acme\n', ''),
    };
    expect(() => load(files)).toThrow(/experience\/lead\/en\.md.*company/);
  });

  it('refuses a content file without frontmatter', () => {
    const files = { ...englishFiles, 'profile/en.md': 'Just text.' };
    expect(() => load(files)).toThrow(/profile\/en\.md.*frontmatter/);
  });

  it.each(locales)('ships complete %s content for every fact', (locale) => {
    const contentDir = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '../../shared/content'
    );
    expect(() => loadSiteContent(locale, nodeContentSource(contentDir, parse))).not.toThrow();
  });
});
