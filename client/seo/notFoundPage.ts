import type { Locale } from '../../shared/data/locales';
import { desktopPath, homePath } from '../src/core/routing/windowRoutes';

export interface NotFoundText {
  title: string;
  back: string;
}

export const notFoundFileName = (locale: Locale): string => `${homePath(locale).slice(1)}404.html`;

export const buildNotFoundPage = (
  locale: Locale,
  name: string,
  text: NotFoundText
): string => `<!doctype html>
<html lang="${locale}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>404 - ${text.title} | ${name}</title>
    <link rel="icon" type="image/svg+xml" href="/avatar.svg" />
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: #0b0d16;
        color: #ffffff;
        font-family: ui-monospace, 'JetBrains Mono', monospace;
      }
      main {
        padding: 2rem;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 12px;
        background: #101317;
      }
      .prompt {
        color: #a651fb;
      }
      .error {
        color: #ef4444;
      }
      a {
        color: #1fd5f9;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>404</h1>
      <p><span class="prompt">artur@cv:~$</span> cd this-page</p>
      <p class="error">bash: cd: this-page: No such file or directory</p>
      <p><a href="${desktopPath(locale)}">${text.back}</a></p>
    </main>
  </body>
</html>
`;
