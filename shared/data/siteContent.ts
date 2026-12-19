import { contactLinks, type ContactLinks } from "./contacts";
import {
  educationFacts,
  type Education,
  type EducationFacts,
} from "./education";
import {
  experienceFacts,
  type ExperienceFacts,
  type ExperienceItem,
} from "./experience";
import type { ChatSectionCopy, LandingContent } from "./landing";
import { localeTags, type Locale } from "./locales";
import type { ProfileData } from "./profile";
import { projectFacts, type Project, type ProjectFacts } from "./projects";
import {
  techStackFacts,
  type TechCategory,
  type TechCategoryFacts,
} from "./techStack";

export interface SiteFacts {
  experience: ExperienceFacts[];
  projects: ProjectFacts[];
  education: EducationFacts;
  techStack: TechCategoryFacts[];
}

export interface SiteContent {
  locale: Locale;
  profile: ProfileData;
  experience: ExperienceItem[];
  projects: Project[];
  education: Education;
  techStack: TechCategory[];
  contacts: ContactLinks;
  landing: LandingContent;
}

export interface ContentSource {
  read: (relativePath: string) => string;
  parseYaml: (text: string) => unknown;
}

export const siteFacts: SiteFacts = {
  experience: experienceFacts,
  projects: projectFacts,
  education: educationFacts,
  techStack: techStackFacts,
};

const presentLabels: Record<Locale, string> = {
  en: "Present",
  uk: "дотепер",
  ru: "настоящее время",
};

const monthStyles: Record<Locale, "short" | "long"> = {
  en: "short",
  uk: "long",
  ru: "long",
};

type Fields = Record<string, unknown>;

interface ContentFile {
  name: string;
  fields: Fields;
  body: string;
}

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

const readContentFile = (source: ContentSource, name: string): ContentFile => {
  const [, yaml, body] = source.read(name).match(FRONTMATTER) ?? [];
  if (yaml === undefined || body === undefined) {
    throw new Error(`${name}: expected YAML frontmatter between --- lines`);
  }
  const fields = source.parseYaml(yaml);
  if (!isFields(fields)) {
    throw new Error(`${name}: frontmatter must be a set of fields`);
  }
  return { name, fields, body };
};

const text = (fields: Fields, key: string, fileName: string): string => {
  const value = fields[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fileName}: field "${key}" must be non-empty text`);
  }
  return value.trim();
};

const textList = (fields: Fields, key: string, fileName: string): string[] => {
  const value = fields[key];
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`${fileName}: field "${key}" must be a list of texts`);
  }
  return value.map((item: string) => item.trim());
};

const group = (fields: Fields, key: string, fileName: string): Fields => {
  const value = fields[key];
  if (!isFields(value)) {
    throw new Error(`${fileName}: field "${key}" must be a group of fields`);
  }
  return value;
};

const paragraphs = (body: string): string[] =>
  body
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.replace(/\s*\r?\n\s*/g, " ").trim())
    .filter(Boolean);

const singleParagraph = (file: ContentFile): string => {
  const [description] = paragraphs(file.body);
  if (!description) {
    throw new Error(`${file.name}: the text below the frontmatter is empty`);
  }
  return description;
};

const formatMonth = (yearMonth: string, locale: Locale): string => {
  const [year, month] = yearMonth.split("-").map(Number);
  const monthName = new Intl.DateTimeFormat(localeTags[locale], {
    month: monthStyles[locale],
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
  return `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} ${year}`;
};

const formatPeriod = (
  { start, end }: ExperienceFacts,
  locale: Locale,
): string =>
  `${formatMonth(start, locale)} - ${end ? formatMonth(end, locale) : presentLabels[locale]}`;

const loadProfile = (source: ContentSource, locale: Locale): ProfileData => {
  const file = readContentFile(source, `profile/${locale}.md`);
  return {
    name: text(file.fields, "name", file.name),
    role: text(file.fields, "role", file.name),
    location: text(file.fields, "location", file.name),
    shortBio: text(file.fields, "shortBio", file.name),
    extendedBio: paragraphs(file.body),
  };
};

const loadExperience = (
  source: ContentSource,
  locale: Locale,
  facts: ExperienceFacts[],
): ExperienceItem[] =>
  facts.map((fact, index) => {
    const file = readContentFile(
      source,
      `experience/${fact.slug}/${locale}.md`,
    );
    return {
      id: index + 1,
      slug: fact.slug,
      company: text(file.fields, "company", file.name),
      period: formatPeriod(fact, locale),
      title: text(file.fields, "title", file.name),
      description: singleParagraph(file),
      highlights: textList(file.fields, "highlights", file.name),
      tags: fact.tags,
    };
  });

const loadProjects = (
  source: ContentSource,
  locale: Locale,
  facts: ProjectFacts[],
): Project[] =>
  facts.map((fact) => {
    const file = readContentFile(source, `projects/${fact.id}/${locale}.md`);
    return {
      id: fact.id,
      title: text(file.fields, "title", file.name),
      subtitle: text(file.fields, "subtitle", file.name),
      role: text(file.fields, "role", file.name),
      description: singleParagraph(file),
      highlights: textList(file.fields, "highlights", file.name),
      tags: fact.tags,
      ...(fact.githubUrl ? { githubUrl: fact.githubUrl } : {}),
      ...(fact.demoUrl ? { demoUrl: fact.demoUrl } : {}),
      cardType: fact.cardType,
    };
  });

const loadEducation = (
  source: ContentSource,
  locale: Locale,
  facts: EducationFacts,
): Education => {
  const file = readContentFile(source, `education/${locale}.md`);
  const degree = group(file.fields, "degree", file.name);
  return {
    degree: {
      title: text(degree, "title", file.name),
      institution: text(degree, "institution", file.name),
      department: text(degree, "department", file.name),
      specialization: text(degree, "specialization", file.name),
      graduationYear: facts.graduationYear,
    },
    courses: facts.courses,
  };
};

const loadTechStack = (
  source: ContentSource,
  locale: Locale,
  facts: TechCategoryFacts[],
): TechCategory[] => {
  const file = readContentFile(source, `tech-stack/${locale}.md`);
  const titles = group(file.fields, "categories", file.name);
  return facts.map((fact) => ({
    ...fact,
    title: text(titles, fact.id, file.name),
  }));
};

const chatSection = (fields: Fields, fileName: string): ChatSectionCopy => ({
  label: text(fields, "label", fileName),
  welcome: text(fields, "welcome", fileName),
  placeholder: text(fields, "placeholder", fileName),
  suggestions: textList(fields, "suggestions", fileName),
});

const loadLanding = (
  source: ContentSource,
  locale: Locale,
  categoryIds: string[],
): LandingContent => {
  const file = readContentFile(source, `landing/${locale}.md`);
  const read = (name: string) => group(file.fields, name, file.name);
  const nav = read("nav");
  const hero = read("hero");
  const experience = read("experience");
  const skills = read("skills");
  const summaries = group(skills, "summaries", file.name);
  const contact = read("contact");
  const startx = read("startx");
  const footer = read("footer");
  const desktop = read("desktop");
  const chat = read("chat");
  const panel = group(chat, "panel", file.name);
  const sections = group(chat, "sections", file.name);
  const name = file.name;
  return {
    nav: {
      brand: text(nav, "brand", name),
      label: text(nav, "label", name),
      languages: text(nav, "languages", name),
      experience: text(nav, "experience", name),
      skills: text(nav, "skills", name),
      contact: text(nav, "contact", name),
      openDesktop: text(nav, "openDesktop", name),
    },
    hero: {
      promptUser: text(hero, "promptUser", name),
      promptCommand: text(hero, "promptCommand", name),
      headline: text(hero, "headline", name),
      intro: text(hero, "intro", name),
      emailMe: text(hero, "emailMe", name),
      downloadCv: text(hero, "downloadCv", name),
      photoAlt: text(hero, "photoAlt", name),
      photoCaption: text(hero, "photoCaption", name),
      aiNote: text(hero, "aiNote", name),
    },
    experience: {
      title: text(experience, "title", name),
      pickCompany: text(experience, "pickCompany", name),
      education: text(experience, "education", name),
      basedIn: text(experience, "basedIn", name),
      workRights: text(experience, "workRights", name),
      askAi: text(experience, "askAi", name),
    },
    skills: {
      title: text(skills, "title", name),
      askAi: text(skills, "askAi", name),
      summaries: Object.fromEntries(
        categoryIds.map((id) => [id, text(summaries, id, name)]),
      ),
    },
    contact: {
      heading: text(contact, "heading", name),
      accent: text(contact, "accent", name),
      github: text(contact, "github", name),
      linkedin: text(contact, "linkedin", name),
      copy: text(contact, "copy", name),
      copied: text(contact, "copied", name),
      reply: text(contact, "reply", name),
    },
    startx: {
      command: text(startx, "command", name),
      text: text(startx, "text", name),
      press: text(startx, "press", name),
    },
    footer: {
      online: text(footer, "online", name),
      branch: text(footer, "branch", name),
      rights: text(footer, "rights", name),
      desktopShortcut: text(footer, "desktopShortcut", name),
      askAi: text(footer, "askAi", name),
      top: text(footer, "top", name),
    },
    chat: {
      title: text(chat, "title", name),
      clear: text(chat, "clear", name),
      clearLabel: text(chat, "clearLabel", name),
      close: text(chat, "close", name),
      closeLabel: text(chat, "closeLabel", name),
      askLabel: text(chat, "askLabel", name),
      assistantName: text(chat, "assistantName", name),
      from: text(chat, "from", name),
      fromPanel: text(chat, "fromPanel", name),
      followUp: text(chat, "followUp", name),
      note: text(chat, "note", name),
      sendLabel: text(chat, "sendLabel", name),
      retry: text(chat, "retry", name),
      errorContact: text(chat, "errorContact", name),
      panel: {
        welcome: text(panel, "welcome", name),
        placeholder: text(panel, "placeholder", name),
        suggestions: textList(panel, "suggestions", name),
      },
      sections: {
        experience: chatSection(group(sections, "experience", name), name),
        skills: chatSection(group(sections, "skills", name), name),
      },
    },
    desktop: {
      title: text(desktop, "title", name),
      description: text(desktop, "description", name),
      backToLanding: text(desktop, "backToLanding", name),
    },
  };
};

export const loadSiteContent = (
  locale: Locale,
  source: ContentSource,
  facts: SiteFacts = siteFacts,
): SiteContent => ({
  locale,
  profile: loadProfile(source, locale),
  experience: loadExperience(source, locale, facts.experience),
  projects: loadProjects(source, locale, facts.projects),
  education: loadEducation(source, locale, facts.education),
  techStack: loadTechStack(source, locale, facts.techStack),
  contacts: contactLinks,
  landing: loadLanding(
    source,
    locale,
    facts.techStack.map(({ id }) => id),
  ),
});
