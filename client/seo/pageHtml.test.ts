import { describe, expect, it } from 'vitest';
import { buildPageHtml, fileNameForPath, serializeHeadTags } from './pageHtml';

describe('fileNameForPath', () => {
  it('serves the desktop from index.html and each window from its own file', () => {
    expect(fileNameForPath('/')).toBe('index.html');
    expect(fileNameForPath('/experience')).toBe('experience.html');
  });
});

describe('serializeHeadTags', () => {
  it('escapes attribute values and title text', () => {
    expect(
      serializeHeadTags([
        { tag: 'title', children: 'Tom & Jerry <3' },
        { tag: 'meta', attrs: { name: 'description', content: 'Say "hi" & <wave>' } },
      ])
    ).toBe(
      '    <title>Tom &amp; Jerry &lt;3</title>\n' +
        '    <meta name="description" content="Say &quot;hi&quot; &amp; &lt;wave&gt;">'
    );
  });

  it('keeps script content as given because it is already made script-safe', () => {
    expect(
      serializeHeadTags([
        { tag: 'script', attrs: { type: 'application/ld+json' }, children: '{"a":"\\u003c"}' },
      ])
    ).toBe('    <script type="application/ld+json">{"a":"\\u003c"}</script>');
  });
});

describe('buildPageHtml', () => {
  const template =
    '<html>\n  <head>\n    <meta charset="UTF-8" />\n  </head>\n  <body>\n    <div id="root"></div>\n  </body>\n</html>';
  const page = buildPageHtml(template, '<main>desktop</main>', '    <title>Desk</title>');

  it('puts the rendered desktop inside the root element', () => {
    expect(page).toContain('<div id="root"><main>desktop</main></div>');
  });

  it('appends the head tags after the existing head so the charset stays first', () => {
    expect(page).toContain('<meta charset="UTF-8" />\n    <title>Desk</title>\n  </head>');
  });
});
