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
    start: "2026-07",
    tags: [
      "Team Leadership",
      "Technical Interviewing",
      "Onboarding",
      "Mentoring",
      "Agentic Model Evaluation",
      "TypeScript",
      "React",
      "Node.js",
      "Python",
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
      "Angular",
      "Grafana",
      "Loki",
      "RBAC",
      "Playwright",
      "Vitest",
    ],
  },
  {
    slug: "independent",
    start: "2023-06",
    end: "2025-07",
    tags: [
      "React",
      "Next.js",
      "Python",
      "FastAPI",
      "Node.js",
      "Express",
      "PostgreSQL",
      "Stripe",
      "Supabase",
      "OAuth",
      "Cloudflare Zero Trust",
    ],
  },
  {
    slug: "realis",
    start: "2025-01",
    end: "2025-06",
    tags: [
      "React",
      "TypeScript",
      "Mobile WebView",
      "Animation",
      "Performance",
    ],
  },
];
