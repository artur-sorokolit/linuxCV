import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';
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
  desktop: {
    experience: [{ slug: 'lead' }, { slug: 'engineer', projectId: 'desk' }],
    projects: [
      { id: 'desk', slug: 'desk-os', kind: 'work', employer: 'engineer', stack: ['React 19'] },
    ],
    techStack: [{ id: 'frontend', tags: ['React', 'RxJS'] }],
  },
};

const desktopFields = {
  about: {
    summary: 'Ships web apps.',
    location: 'Lviv, UA',
    available: 'available',
    facts: [{ value: '3+ years', label: 'in production' }],
  },
  terminal: { stack: 'React · Node.js' },
  experience: {
    lead: { company: 'Acme', title: 'Engineer', summary: 'Builds.', results: [] },
    engineer: {
      company: 'Initech',
      title: 'Engineer',
      summary: 'Built the grid.',
      results: [{ value: '−35%', label: 'query time' }],
    },
  },
  projects: {
    desk: { title: 'Desk OS', summary: 'A desktop.', built: 'Windows that drag.' },
  },
  techStack: {
    frontend: { title: 'Frontend', heading: 'Fast screens', summary: 'React apps.' },
  },
  education: {
    degree: 'BSc in Cybersecurity',
    school: 'KAI',
    country: 'Ukraine',
    usedIn: ['audits', 'access control'],
  },
};

const landingFields = {
  nav: {
    brand: '~/jane.dev',
    label: 'Main navigation',
    languages: 'Language',
    experience: 'Experience',
    skills: 'Skills',
    contact: 'Contact',
    openDesktop: 'Open my desktop',
  },
  hero: {
    promptUser: 'jane@dev',
    promptCommand: ':~$ whoami',
    headline: 'Jane builds things.',
    intro: 'Mostly React.',
    emailMe: 'Email me',
    downloadCv: 'Download CV',
    photoAlt: 'Jane by the sea',
    photoCaption: 'FIG. 1',
    aiNote: 'ask my AI',
  },
  experience: {
    title: '~/experience',
    pickCompany: 'pick a company',
    education: 'education',
    basedIn: 'based in',
    workRights: 'full work rights',
    askAi: 'Ask AI about this job',
  },
  skills: {
    title: '~/skills',
    askAi: 'Ask AI what he is strongest at',
    summaries: { frontend: 'The screens people click.' },
  },
  contact: {
    heading: 'Have a product?',
    accent: 'Talk to me.',
    github: 'GitHub',
    linkedin: 'LinkedIn',
    copy: 'Copy',
    copied: 'Copied',
    reply: 'I reply within a day',
  },
  startx: { command: '$ startx', text: 'Open the desktop.', press: 'Press D' },
  footer: {
    online: 'online',
    branch: 'main',
    rights: '© 2026 Jane',
    desktopShortcut: 'D desktop',
    askAi: 'ask AI',
    top: 'top',
  },
  chat: {
    title: '✦ Ask',
    clear: 'clear',
    clearLabel: 'Clear the conversation',
    close: 'esc ×',
    closeLabel: 'Close the chat',
    askLabel: 'Ask AI',
    assistantName: 'jane-ai',
    from: 'from',
    fromPanel: 'from panel',
    followUp: 'Ask a follow-up…',
    note: 'Answers come from the CV.',
    sendLabel: 'Send',
    retry: 'Retry',
    errorContact: 'Or write to',
    panel: { welcome: 'Hi!', placeholder: 'Ask anything…' },
    sections: {
      experience: {
        label: 'about {subject}',
        welcome: 'Ask about {subject}.',
        placeholder: 'Ask about {subject}…',
        suggestions: ['What did she build?'],
      },
      skills: {
        label: 'about her skills',
        welcome: 'Ask about skills.',
        placeholder: 'Ask about skills…',
        suggestions: ['Strongest?'],
      },
    },
  },
  desktop: { title: 'Desktop', description: 'The desktop CV.', backToLanding: '← landing' },
};

const contentFile = (fields: object) => `---\n${stringify(fields)}---\n`;

const englishFiles: Record<string, string> = {
  'landing/en.md': contentFile(landingFields),
  'desktop/en.md': contentFile(desktopFields),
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

  it('reads every landing text from its own file', () => {
    expect(load().landing).toEqual(landingFields);
  });

  it('joins the short desktop texts with their dates, links and stacks', () => {
    expect(load().desktop).toEqual({
      about: desktopFields.about,
      terminal: desktopFields.terminal,
      education: desktopFields.education,
      experience: [
        {
          slug: 'lead',
          company: 'Acme',
          period: 'Aug 2026 – now',
          title: 'Engineer',
          summary: 'Builds.',
          results: [],
        },
        {
          slug: 'engineer',
          company: 'Initech',
          period: 'Aug 2025 – Jul 2026',
          title: 'Engineer',
          summary: 'Built the grid.',
          results: [{ value: '−35%', label: 'query time' }],
          projectId: 'desk',
        },
      ],
      projects: [
        {
          id: 'desk',
          slug: 'desk-os',
          kind: 'work',
          title: 'Desk OS',
          summary: 'A desktop.',
          built: 'Windows that drag.',
          role: 'Author',
          years: '2025 – 2026',
          employer: 'Initech',
          stack: ['React 19'],
          demoUrl: 'https://example.test/',
        },
      ],
      techStack: [
        {
          id: 'frontend',
          title: 'Frontend',
          heading: 'Fast screens',
          summary: 'React apps.',
          tags: ['React', 'RxJS'],
        },
      ],
    });
  });

  it('writes the year once when a short period stays within it', () => {
    const [lead, engineer] = facts.experience;
    const withinOneYear = {
      ...facts,
      experience: [lead, { ...engineer, start: '2025-01', end: '2025-06' }],
    };
    const { desktop } = loadSiteContent('en', sourceOf(englishFiles), withinOneYear);
    expect(desktop.experience[1].period).toBe('Jan – Jun 2025');
    expect(desktop.projects[0].years).toBe('2025');
  });

  it('names the file and the field when a desktop text is missing', () => {
    const files = {
      ...englishFiles,
      'desktop/en.md': contentFile({ ...desktopFields, projects: { desk: { title: 'Desk OS' } } }),
    };
    expect(() => load(files)).toThrow(/desktop\/en\.md.*summary/);
  });

  it('names the file and the field when a landing text is missing', () => {
    const { hero, ...withoutHero } = landingFields;
    const { headline, ...heroWithoutHeadline } = hero;
    const files = {
      ...englishFiles,
      'landing/en.md': contentFile({ ...withoutHero, hero: heroWithoutHeadline }),
    };
    expect(headline).toBeTruthy();
    expect(() => load(files)).toThrow(/landing\/en\.md.*headline/);
  });

  it('asks for a landing summary of every tech category', () => {
    const files = {
      ...englishFiles,
      'landing/en.md': contentFile({
        ...landingFields,
        skills: { ...landingFields.skills, summaries: {} },
      }),
    };
    expect(() => load(files)).toThrow(/landing\/en\.md.*frontend/);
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
