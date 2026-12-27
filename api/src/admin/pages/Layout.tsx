import { raw } from 'hono/html';
import type { PropsWithChildren } from 'hono/jsx';
import { ADMIN_BUNDLES } from '../../generated/adminAssets';

export type AdminSection = 'applications' | 'sessions' | 'contacts' | 'claude' | 'settings';

const SECTIONS: readonly { id: AdminSection; href: string; label: string }[] = [
  { id: 'applications', href: '/applications', label: 'Applications' },
  { id: 'sessions', href: '/sessions', label: 'Chat sessions' },
  { id: 'contacts', href: '/contacts', label: 'Emails' },
  { id: 'claude', href: '/claude', label: 'Claude' },
  { id: 'settings', href: '/settings', label: 'Settings' },
];

export type AdminBundle = 'applications' | 'claude' | 'sessions';

interface LayoutProps {
  title: string;
  section?: AdminSection;
  fullSize?: boolean;
  bundle?: AdminBundle;
}

const stylesheets = (files: readonly string[]) =>
  files
    .filter((file) => file.endsWith('.css'))
    .map((file) => <link rel="stylesheet" href={`/assets/${file}`} />);

const scripts = (files: readonly string[]) =>
  files
    .filter((file) => file.endsWith('.js'))
    .map((file) => <script type="module" src={`/assets/${file}`} />);

export const Layout = ({
  title,
  section,
  fullSize = false,
  bundle,
  children,
}: PropsWithChildren<LayoutProps>) => (
  <>
    {raw('<!doctype html>')}
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <title>{`${title} · linuxCV admin`}</title>
        {stylesheets(ADMIN_BUNDLES.admin)}
        {bundle && stylesheets(ADMIN_BUNDLES[bundle])}
        {bundle && scripts(ADMIN_BUNDLES[bundle])}
      </head>
      <body>
        <header class="shell-header">
          <strong class="brand">linuxCV admin</strong>
          <nav class="shell-nav">
            {SECTIONS.map(({ id, href, label }) => (
              <a href={href} aria-current={id === section ? 'page' : undefined}>
                {label}
              </a>
            ))}
          </nav>
        </header>
        <main class={fullSize ? 'full-size' : undefined}>{children}</main>
      </body>
    </html>
  </>
);
