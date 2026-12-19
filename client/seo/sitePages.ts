import { locales, type Locale } from '../../shared/data/locales';
import type { SiteContent } from '../../shared/data/siteContent';
import { en } from '../src/i18n/messages/en';
import { ru } from '../src/i18n/messages/ru';
import { uk } from '../src/i18n/messages/uk';
import type { Messages } from '../src/i18n/messages/en';
import {
  desktopPath,
  homePath,
  pathForWindow,
  routedWindowIds,
  type RoutedWindowId,
} from '../src/core/routing/windowRoutes';

export interface SitePage {
  path: string;
  locale: Locale;
  windowId?: RoutedWindowId;
  isDesktop?: boolean;
  title: string;
  description: string;
}

const messages: Record<Locale, Messages> = { en, uk, ru };

type WindowDescriptions = (content: SiteContent) => Record<RoutedWindowId, string>;

const windowDescriptions: Record<Locale, WindowDescriptions> = {
  en: ({ profile, education }) => ({
    about: `${profile.name}, ${profile.role} based in ${profile.location}. Background, focus areas and how I build products end to end.`,
    experience: `Work history of ${profile.name}: team leadership, agentic model evaluation, an enterprise CTRM platform and contract full-stack work since 2023.`,
    projects: `Projects by ${profile.name}: this linuxCV desktop, the Graintrack CTRM platform, Telegram games and agentic model evaluation, with stacks and results.`,
    education: `Education of ${profile.name}: ${education.degree.title}, ${education.degree.graduationYear}, plus courses in Python, TypeScript, React and Node.js.`,
    tech: `Tech stack of ${profile.name}: React, TypeScript, Next.js, Node.js, Python, Django, PostgreSQL, Docker, Playwright and AI-assisted development.`,
    contact: `Contact ${profile.name}, ${profile.role}, by email, GitHub or LinkedIn. Open to new opportunities and project discussions.`,
  }),
  uk: ({ profile, education }) => ({
    about: `${profile.name}, ${profile.role}, ${profile.location}. Біографія, фокус роботи і те, як я будую продукти від початку до кінця.`,
    experience: `Досвід роботи: керування командою, оцінювання агентних моделей коду, корпоративна CTRM-платформа та контрактна full-stack розробка з 2023 року.`,
    projects: `Проєкти: цей робочий стіл linuxCV, CTRM-платформа Graintrack, ігри для Telegram та оцінювання агентних моделей коду, зі стеком і результатами.`,
    education: `Освіта: ${education.degree.title}, ${education.degree.graduationYear}, ${education.degree.institution}. Також курси з Python, TypeScript, React і Node.js.`,
    tech: `Стек технологій: React, TypeScript, Next.js, Node.js, Python, Django, PostgreSQL, Docker, Playwright і розробка з допомогою AI-інструментів.`,
    contact: `Зв’яжіться зі мною через email, GitHub або LinkedIn. ${profile.name}, ${profile.role}, відкритий до нових пропозицій і проєктів.`,
  }),
  ru: ({ profile, education }) => ({
    about: `${profile.name}, ${profile.role}, ${profile.location}. Биография, фокус работы и то, как я строю продукты от начала до конца.`,
    experience: `Опыт работы: руководство командой, оценка агентных моделей кода, корпоративная CTRM-платформа и контрактная full-stack разработка с 2023 года.`,
    projects: `Проекты: этот рабочий стол linuxCV, CTRM-платформа Graintrack, игры для Telegram и оценка агентных моделей кода, со стеком и результатами.`,
    education: `Образование: ${education.degree.title}, ${education.degree.graduationYear}, ${education.degree.institution}. Также курсы по Python, TypeScript, React и Node.js.`,
    tech: `Стек технологий: React, TypeScript, Next.js, Node.js, Python, Django, PostgreSQL, Docker, Playwright и разработка с помощью AI-инструментов.`,
    contact: `Свяжитесь со мной по email, через GitHub или LinkedIn. ${profile.name}, ${profile.role}, открыт к новым предложениям и проектам.`,
  }),
};

const desktopDescriptions: Record<Locale, (content: SiteContent) => string> = {
  en: ({ profile }) =>
    `The desktop version of ${profile.name}'s CV: open folders for experience, projects, education and tech stack, or ask the AI assistant about the work.`,
  uk: ({ profile }) =>
    `Версія CV у стилі робочого столу Linux, ${profile.name}: відкривайте папки з досвідом, проєктами й освітою або запитайте AI-асистента про мою роботу.`,
  ru: ({ profile }) =>
    `Версия CV в стиле рабочего стола Linux, ${profile.name}: открывайте папки с опытом, проектами и образованием или спросите AI-ассистента о моей работе.`,
};

export const buildLocalePages = (content: SiteContent): SitePage[] => {
  const { locale, profile } = content;
  const descriptions = windowDescriptions[locale](content);
  return [
    {
      path: homePath(locale),
      locale,
      title: `${profile.name} - ${profile.role}`,
      description: profile.shortBio,
    },
    {
      path: desktopPath(locale),
      locale,
      isDesktop: true,
      title: `${messages[locale].desktop.title} - ${profile.name}`,
      description: desktopDescriptions[locale](content),
    },
    ...routedWindowIds.map((windowId) => ({
      path: pathForWindow(windowId, locale),
      locale,
      windowId,
      title: `${messages[locale].windowTitles[windowId]} - ${profile.name}`,
      description: descriptions[windowId],
    })),
  ];
};

export const buildSitePages = (content: Record<Locale, SiteContent>): SitePage[] =>
  locales.flatMap((locale) => buildLocalePages(content[locale]));
