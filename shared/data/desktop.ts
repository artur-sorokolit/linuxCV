export type ProjectKind = "work" | "personal";

export interface DesktopExperienceFacts {
  slug: string;
  projectId?: string;
}

export interface DesktopProjectFacts {
  id: string;
  slug: string;
  kind: ProjectKind;
  employer?: string;
  start?: string;
  stack?: string[];
}

export interface DesktopTechFacts {
  id: string;
  tags: string[];
}

export interface DesktopFacts {
  experience: DesktopExperienceFacts[];
  projects: DesktopProjectFacts[];
  techStack: DesktopTechFacts[];
}

export interface Measure {
  value: string;
  label: string;
}

export interface DesktopExperience {
  slug: string;
  company: string;
  period: string;
  title: string;
  summary: string;
  results: Measure[];
  projectId?: string;
}

export interface DesktopProject {
  id: string;
  slug: string;
  kind: ProjectKind;
  title: string;
  summary: string;
  built: string;
  role: string;
  years?: string;
  employer?: string;
  stack: string[];
  githubUrl?: string;
  demoUrl?: string;
}

export interface DesktopTechGroup {
  id: string;
  title: string;
  heading: string;
  summary: string;
  tags: string[];
}

export interface DesktopContent {
  about: {
    summary: string;
    location: string;
    available: string;
    facts: Measure[];
  };
  terminal: { stack: string };
  experience: DesktopExperience[];
  projects: DesktopProject[];
  techStack: DesktopTechGroup[];
  education: {
    degree: string;
    school: string;
    country: string;
    usedIn: string[];
  };
}

export const desktopFacts: DesktopFacts = {
  experience: [
    { slug: "uitop" },
    { slug: "graintrack", projectId: "graintrack" },
    { slug: "independent" },
    { slug: "realis", projectId: "realis" },
  ],
  projects: [
    { id: "linuxcv", slug: "linuxcv", kind: "personal", start: "2026-03" },
    {
      id: "surge-ai",
      slug: "surge-ai",
      kind: "work",
      employer: "uitop",
    },
    {
      id: "graintrack",
      slug: "graintrack-ctrm",
      kind: "work",
      employer: "graintrack",
      stack: [
        "React 19",
        "RxJS",
        "TypeScript",
        "React Query",
        "Django",
        "PostgreSQL",
        "Playwright",
      ],
    },
    { id: "realis", slug: "realis-game", kind: "work", employer: "realis" },
    { id: "bottle", slug: "spin-the-bottle", kind: "personal" },
  ],
  techStack: [
    {
      id: "frontend",
      tags: [
        "TypeScript",
        "JavaScript",
        "React 19",
        "Next.js",
        "TanStack Query",
        "RxJS",
        "Angular",
        "Tailwind CSS",
        "HTML5 / CSS3",
        "WCAG",
        "ARIA",
      ],
    },
    {
      id: "backend",
      tags: [
        "Node.js",
        "Express.js",
        "Python",
        "Django",
        "FastAPI",
        "REST APIs",
        "Webhooks",
        "Stripe",
        "OAuth",
        "RBAC",
        "OWASP Top 10",
      ],
    },
    {
      id: "databases",
      tags: ["PostgreSQL", "Supabase", "Redis", "SQLite", "Row-level security"],
    },
    {
      id: "devops",
      tags: [
        "Docker",
        "Git",
        "GitHub Actions",
        "Linux",
        "Cloudflare Zero Trust",
        "Tunnels",
        "Sentry",
        "Grafana",
        "Loki",
        "PostHog",
        "SSH · tmux",
      ],
    },
    {
      id: "ai-testing",
      tags: [
        "Claude Code",
        "Cursor",
        "LLM APIs",
        "Prompt engineering",
        "Model evaluation",
        "Playwright",
        "Vitest",
        "E2E tests",
        "SonarQube",
      ],
    },
  ],
};
