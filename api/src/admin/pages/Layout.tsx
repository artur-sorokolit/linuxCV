import type { PropsWithChildren } from 'hono/jsx';

export type AdminSection = 'sessions' | 'contacts' | 'settings';

const SECTIONS: readonly { id: AdminSection; href: string; label: string }[] = [
  { id: 'sessions', href: '/sessions', label: 'Chat sessions' },
  { id: 'contacts', href: '/contacts', label: 'Emails' },
  { id: 'settings', href: '/settings', label: 'Settings' },
];

interface LayoutProps {
  title: string;
  section?: AdminSection;
}

export const Layout = ({ title, section, children }: PropsWithChildren<LayoutProps>) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{`${title} · linuxCV admin`}</title>
      <link rel="stylesheet" href="/admin.css" />
    </head>
    <body>
      <header>
        <strong>linuxCV admin</strong>
        <nav>
          {SECTIONS.map(({ id, href, label }) => (
            <a href={href} aria-current={id === section ? 'page' : undefined}>
              {label}
            </a>
          ))}
        </nav>
      </header>
      <main>{children}</main>
    </body>
  </html>
);
