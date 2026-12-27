import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MarkdownMessage from './MarkdownMessage';

describe('MarkdownMessage', () => {
  it('formats the reply', () => {
    expect(renderToStaticMarkup(<MarkdownMessage content="**React** and TypeScript" />)).toContain(
      '<strong>React</strong>'
    );
  });

  it('never loads a picture that the reply points to', () => {
    const markup = renderToStaticMarkup(
      <MarkdownMessage content="Look ![photo](https://example.com/spy.png) here" />
    );

    expect(markup).not.toContain('<img');
    expect(markup).not.toContain('example.com');
  });
});
