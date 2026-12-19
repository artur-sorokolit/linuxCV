import { chatSuggestions } from '../../../../shared/data/chatSuggestions';
import type { CourseLevel } from '@shared/data/education';

export const en = {
  windowTitles: {
    chat: 'AI Assistant',
    about: 'About Me',
    experience: 'Experience',
    projects: 'Projects',
    education: 'Education',
    tech: 'Tech Stack',
    contact: 'Contact',
  },
  topBar: {
    activities: 'Activities',
  },
  language: {
    switcherLabel: 'Change language',
  },
  desktop: {
    title: 'Desktop',
    status: 'Available for opportunities',
    hint: 'Click on folders to explore my workspace',
    backToLanding: '← landing',
  },
  landing: {
    nav: {
      label: 'Main navigation',
      experience: 'Experience',
      skills: 'Skills',
      contact: 'Contact',
      languages: 'Language',
      openDesktop: 'Open my desktop',
    },
    hero: {
      headline: 'Artur, full-stack engineer. I build web products end to end.',
      intro: (location: string) =>
        `Mostly TypeScript, React, Node.js and Python (Django, FastAPI) on PostgreSQL. Based in ${location}.`,
      emailMe: 'Email me',
      downloadCv: 'Download CV · PDF',
      photoAlt: 'Artur Sorokolit by the sea',
      photoCaption: 'FIG. 1 — cool_developer.jpg',
    },
    experience: {
      pickCompany: 'pick a company ↑',
      education: 'education',
      basedIn: 'based in',
      workRights: 'full UK work rights',
    },
    skills: {
      summaries: {
        frontend: 'The screens people click and read: fast, accessible, on any device.',
        backend: 'The services and APIs behind the screens: reliable, tested, easy to extend.',
        databases: 'Where the data lives: modelled carefully and fast to query.',
        devops: 'How it ships and stays up: containers, pipelines, monitoring.',
        testing: 'How I know it works and stays safe: tests, reviews, secure defaults.',
        ai: 'Building with LLMs and judging how well coding agents really perform.',
      },
    },
    contact: {
      heading: 'Have a product in mind?',
      accent: "Let's talk.",
      copy: 'Copy',
      copied: 'Copied',
      reply: '← I reply within a day',
    },
    startx: {
      command: '~/artur-sorokolit.uk $ startx',
      text: 'Open the dark Linux-desktop version, with the AI agent.',
      press: 'Press D →',
    },
    footer: {
      online: 'online',
      rights: '© 2026 Artur Sorokolit',
      desktopShortcut: 'D desktop',
      top: '↑ top',
    },
  },
  intro: {
    text: (bio: string, location: string) =>
      `${bio} Based in ${location}. Open a folder or ask the AI assistant anything about my work.`,
    downloadCv: 'Download CV (PDF)',
  },
  banner: {
    title: "Let's Build Something",
    subtitle: 'Great Together',
    text: 'Have a project in mind or want to discuss opportunities?',
    button: 'Send a Message',
  },
  window: {
    minimize: 'Minimize',
    maximize: 'Maximize',
    restore: 'Restore',
    close: 'Close',
  },
  about: {
    greeting: "Hi, I'm Artur,",
  },
  experience: {
    title: 'Professional',
    titleAccent: 'Journey',
  },
  projects: {
    root: 'root',
    folder: 'projects',
    itemCount: (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`,
    overview: 'Overview',
    techStack: 'Tech Stack',
    contributions: 'Key Contributions & Architecture',
    sourceCode: 'Source Code',
    open: 'Open',
  },
  education: {
    title: 'Academic',
    titleAccent: 'Background',
    subtitle: 'Formal education & professional training',
    academicIcon: 'Academic',
    coursesIcon: 'Certifications',
    graduated: (year: number) => `Graduated ${year}`,
    courses: 'Programming Courses',
    levels: {
      advanced: 'Advanced',
      intermediate: 'Intermediate',
    } satisfies Record<CourseLevel, string>,
  },
  tech: {
    title: 'Tools &',
    titleAccent: 'Technologies',
    subtitle: 'A curated collection of technologies I use to bring ideas to life',
  },
  contact: {
    title: 'Want to get in touch?',
    subtitle: 'Drop me a line',
    name: 'Name',
    namePlaceholder: 'Enter your name',
    email: 'Email Address',
    emailPlaceholder: 'Enter your email',
    message: 'Message',
    messagePlaceholder: 'Enter your message',
    send: 'Send Message',
    sending: 'Sending...',
    success: 'Message sent successfully!',
    error: 'Failed to send message. Try again.',
  },
  notFound: {
    title: 'Page not found',
    back: 'Back to the desktop',
  },
  chat: {
    title: 'AI Assistant',
    previousChats: 'Previous chats',
    newChat: 'New Chat',
    historyTitle: 'Previous Chats',
    noHistory: 'No previous chats',
    placeholder: 'Ask anything',
    stop: 'Stop Generation',
    send: 'Send message',
    emptyTitle: 'Ask me anything',
    emptySubtitle: "I'm an AI assistant trained on Artur's portfolio",
    resize: 'Resize chat width',
    resizeHint: 'Drag to resize, double-click to reset',
    noResponse: 'No response',
    stopped: 'Generation stopped.',
    errors: {
      network:
        "Couldn't reach the server. This usually means too many requests in a few seconds or a dropped connection. Wait about 10 seconds and try again.",
      rateLimited: 'Too many messages in a short time. Wait a minute and try again.',
      dailyLimit: "You've reached today's limit of 100 messages. Please come back tomorrow.",
      modelsBusy: 'All free AI models are busy right now. Try again in a minute.',
      modelTimeout: 'The model took too long to answer. Try again or pick another model.',
      modelError: 'The AI model failed to answer. Try again or pick another model.',
      chatUnavailable: 'The chat is unavailable right now. You can still reach Artur by email.',
      streamCut: 'The answer was cut off because the connection dropped. Send the message again.',
      sessionNotFound: 'This conversation no longer exists. Start a new chat.',
      invalidMessage: "The message couldn't be sent: it is empty or too long.",
      serverUnavailable: (status: number) =>
        `The server is unavailable right now (HTTP ${status}). Try again in a minute.`,
      unknown: (code: string) => `Something went wrong on the server (${code}). Try again.`,
    },
    suggestions: chatSuggestions.en,
  },
};

export type Messages = typeof en;
