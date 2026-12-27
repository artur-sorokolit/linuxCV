import type { PropsWithChildren } from 'hono/jsx';
import { ADMIN_ASSETS } from '../../generated/adminAssets';

export type AdminSection = 'applications' | 'sessions' | 'contacts' | 'claude' | 'settings';

const SECTIONS: readonly { id: AdminSection; href: string; label: string }[] = [
  { id: 'applications', href: '/applications', label: 'Applications' },
  { id: 'sessions', href: '/sessions', label: 'Chat sessions' },
  { id: 'contacts', href: '/contacts', label: 'Emails' },
  { id: 'claude', href: '/claude', label: 'Claude' },
  { id: 'settings', href: '/settings', label: 'Settings' },
];

export type AdminBundle = 'applications' | 'claude';

interface LayoutProps {
  title: string;
  section?: AdminSection;
  wide?: boolean;
  bundle?: AdminBundle;
}

export const Layout = ({
  title,
  section,
  wide = false,
  bundle,
  children,
}: PropsWithChildren<LayoutProps>) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{`${title} · linuxCV admin`}</title>
      <link rel="stylesheet" href="/admin.css" />
      {ADMIN_ASSETS.filter(({ name }) => name === `${bundle}.css`).map(({ name }) => (
        <link rel="stylesheet" href={`/assets/${name}`} />
      ))}
      {bundle && <script type="module" src={`/assets/${bundle}.js`} />}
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
      <main class={wide ? 'wide' : undefined}>{children}</main>
    </body>
  </html>
);
