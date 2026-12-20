export interface ProjectFacts {
  id: string;
  tags: string[];
  githubUrl?: string;
  demoUrl?: string;
  cardType: "wide" | "high";
}

export interface Project extends ProjectFacts {
  title: string;
  subtitle: string;
  role: string;
  description: string;
  highlights: string[];
}

export const projectFacts: ProjectFacts[] = [
  {
    id: "linuxcv",
    tags: [
      "React 19",
      "TypeScript",
      "Framer Motion",
      "Vanilla CSS",
      "Hono",
      "Cloudflare Workers",
      "Cloudflare D1",
      "OpenRouter LLM",
    ],
    githubUrl: "https://github.com/artur-sorokolit/linuxCV",
    demoUrl: "https://artur-sorokolit.uk/",
    cardType: "wide",
  },
  {
    id: "surge-ai",
    tags: [
      "Agentic Model Evaluation",
      "TypeScript",
      "React",
      "Node.js",
      "Python",
      "LLM Tooling",
      "Prompt Engineering",
    ],
    cardType: "wide",
  },
  {
    id: "graintrack",
    tags: [
      "React",
      "RxJS",
      "TypeScript",
      "React Query",
      "Tailwind CSS",
      "High-Density Grids",
      "Angular",
      "Python",
      "Django",
      "PostgreSQL",
    ],
    demoUrl: "https://graintrack.com/en/",
    cardType: "high",
  },
  {
    id: "realis",
    tags: ["React", "TypeScript", "Redux", "Web socket", "Framer motion"],
    demoUrl: "https://realis.network/",
    cardType: "high",
  },
  {
    id: "bottle",
    tags: [
      "React 19",
      "TypeScript",
      "WebSockets",
      "Framer Motion",
      "Telegram Mini Apps API",
      "PostHog Analytics",
      "i18next",
    ],
    cardType: "wide",
  },
];
