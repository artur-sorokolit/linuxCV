export interface TechCategoryFacts {
  id: string;
  color: string;
  tags: string[];
}

export interface TechCategory extends TechCategoryFacts {
  title: string;
}

export const techStackFacts: TechCategoryFacts[] = [
  {
    id: "frontend",
    color: "#A651FB",
    tags: [
      "React 19",
      "TypeScript",
      "JavaScript (ES6+)",
      "React Query",
      "RxJS",
      "Next.js",
      "Angular",
      "Tailwind CSS",
      "HTML5/CSS3",
      "Web Accessibility (WCAG, ARIA)",
      "Framer Motion",
      "Vite",
    ],
  },
  {
    id: "backend",
    color: "#3C83F6",
    tags: [
      "Node.js",
      "Express.js",
      "Python",
      "Django",
      "Celery",
      "FastAPI",
      "REST APIs",
      "WebSockets",
      "Webhooks",
      "Stripe",
      "OAuth",
      "Supabase",
    ],
  },
  {
    id: "databases",
    color: "#1FD5F9",
    tags: ["PostgreSQL", "Redis", "SQLite3", "MongoDB"],
  },
  {
    id: "devops",
    color: "#F59E0B",
    tags: [
      "Docker",
      "Git",
      "GitHub Actions",
      "CI/CD",
      "Linux Admin",
      "Cloudflare Zero Trust",
      "Cloudflare Tunnels",
      "Self-Hosted Deployment",
      "Sentry",
      "Grafana",
      "Loki",
      "PostHog",
      "AWS",
    ],
  },
  {
    id: "testing",
    color: "#10B981",
    tags: [
      "Playwright",
      "Vitest",
      "E2E Testing",
      "Unit Testing",
      "OWASP Top 10",
      "Secure SDLC",
      "RBAC",
      "Row-Level Security",
      "SonarQube",
    ],
  },
  {
    id: "ai",
    color: "#EC4899",
    tags: [
      "Agentic Model Evaluation",
      "LLM Integration",
      "Prompt Engineering",
      "MCP",
      "Claude Code",
      "Cursor",
      "OpenAI",
      "Anthropic",
      "Gemini",
      "OpenRouter",
      "AI-Assisted Development",
    ],
  },
];
