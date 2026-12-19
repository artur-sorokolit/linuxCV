import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StreamingMessage } from './StreamingMessage';

const render = (props: Parameters<typeof StreamingMessage>[0]) =>
  renderToStaticMarkup(<StreamingMessage {...props} />);

describe('StreamingMessage', () => {
  it('renders the received text as a terminal line', () => {
    const markup = render({ text: 'Artur builds web apps.', done: false, onRevealed: () => {} });

    expect(markup).toContain('Artur builds web apps.');
    expect(markup).toContain('chat-stream__text');
  });

  it('keeps a one-character cursor after the text while the answer is still arriving', () => {
    const markup = render({ text: 'Artur', done: false, onRevealed: () => {} });

    expect(markup).toContain('chat-stream__cursor');
  });

  it('drops the cursor once the stream finished and the whole text is shown', () => {
    const markup = render({ text: 'Artur builds web apps.', done: true, onRevealed: () => {} });

    expect(markup).not.toContain('chat-stream__cursor');
  });
});
