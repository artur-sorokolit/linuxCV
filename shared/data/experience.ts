export interface ExperienceFacts {
  slug: string;
  start: string;
  end?: string;
  tags: string[];
}

export interface ExperienceItem {
  id: number;
  slug: string;
  company: string;
  period: string;
  title: string;
  description: string;
  highlights: string[];
  tags: string[];
}

export const experienceFacts: ExperienceFacts[] = [
  {
    slug: "uitop-team-lead",
    start: "2026-08",
    tags: [
      "Team Leadership",
      "Onboarding",
      "Agentic Model Evaluation",
      "TypeScript",
      "React",
      "Node.js",
      "Python",
      "LLM Tooling",
    ],
  },
  {
    slug: "uitop-software-engineer",
    start: "2026-07",
    end: "2026-08",
    tags: [
      "Agentic Model Evaluation",
      "TypeScript",
      "React",
      "Node.js",
      "Python",
      "LLM Tooling",
      "Prompt Engineering",
    ],
  },
  {
    slug: "graintrack",
    start: "2025-08",
    end: "2026-07",
    tags: [
      "React 19",
      "RxJS",
      "TypeScript",
      "React Query",
      "Python",
      "Django",
      "PostgreSQL",
      "AngularJS",
      "Playwright",
      "Vitest",
    ],
  },
  {
    slug: "independent",
    start: "2023-06",
    end: "2025-07",
    tags: [
      "React 19",
      "Next.js",
      "Node.js",
      "Express",
      "Telegram Web Apps",
      "Cloudflare Zero Trust",
      "LLM Integration",
    ],
  },
  {
    slug: "realis",
    start: "2025-01",
    end: "2025-06",
    tags: [
      "React",
      "TypeScript",
      "Redux",
      "WebSockets",
      "Telegram Web Apps",
      "Performance",
    ],
  },
];
