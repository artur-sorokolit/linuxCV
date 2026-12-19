import { describe, expect, it } from 'vitest';
import { CodeFenceFilter, MAX_CODE_LINES } from './streamFilter';

const run = (chunks: string[]) => {
  const filter = new CodeFenceFilter();
  let text = '';
  for (const chunk of chunks) {
    const result = filter.feed(chunk);
    text += result.text;
    if (result.refused) {
      return { text, refused: true };
    }
  }
  const tail = filter.finish();
  return { text: text + tail.text, refused: tail.refused };
};

const codeBlock = (lines: number, language = 'ts') =>
  [
    '```' + language,
    ...Array.from({ length: lines }, (_, i) => `const value${i} = ${i};`),
    '```',
    '',
  ].join('\n');

describe('CodeFenceFilter', () => {
  it('passes ordinary prose straight through', () => {
    const result = run(['Artur builds ', 'web applications.']);

    expect(result).toEqual({ text: 'Artur builds web applications.', refused: false });
  });

  it('holds a fence until it closes so the visitor never sees half a block', () => {
    const filter = new CodeFenceFilter();

    const opening = filter.feed('Look:\n```ts\nconst a = 1;\n');

    expect(opening.text).toBe('Look:\n');
    expect(opening.refused).toBe(false);
  });

  it('releases a short fence whole once it closes', () => {
    const result = run(['Look:\n', '```ts\n', 'const a = 1;\n', '```\n', 'That is all.']);

    expect(result.text).toBe('Look:\n```ts\nconst a = 1;\n```\nThat is all.');
    expect(result.refused).toBe(false);
  });

  it('lets a fence of exactly the allowed number of lines through', () => {
    const result = run([codeBlock(MAX_CODE_LINES)]);

    expect(result.refused).toBe(false);
    expect(result.text).toContain(`value${MAX_CODE_LINES - 1}`);
  });

  it('refuses a fence one line over the limit', () => {
    const result = run([codeBlock(MAX_CODE_LINES + 1)]);

    expect(result.refused).toBe(true);
  });

  it('stops streaming as soon as the answer turns into a dump', () => {
    const filter = new CodeFenceFilter();
    filter.feed('```ts\n');

    const verdicts = Array.from(
      { length: MAX_CODE_LINES + 1 },
      (_, line) => filter.feed(`const value${line} = ${line};\n`).refused
    );

    expect(verdicts.at(-1)).toBe(true);
  });

  it('counts fences across the whole answer rather than one at a time', () => {
    const half = Math.floor(MAX_CODE_LINES / 2) + 1;
    const result = run(['First:\n', codeBlock(half), 'Second:\n', codeBlock(half)]);

    expect(result.refused).toBe(true);
  });

  it('keeps inline backticks at the start of a line as ordinary text', () => {
    const result = run(['``value`` is short.\n', '`x` too.']);

    expect(result).toEqual({ text: '``value`` is short.\n`x` too.', refused: false });
  });

  it('keeps a held line start when the next chunk turns it into prose', () => {
    const result = run(['Use:\n`', 'npm test` to run it.\n', '  ', 'indented line']);

    expect(result).toEqual({
      text: 'Use:\n`npm test` to run it.\n  indented line',
      refused: false,
    });
  });

  it('detects a fence marker split across chunks', () => {
    const filter = new CodeFenceFilter();

    const first = filter.feed('Here:\n``');
    const second = filter.feed('`ts\nconst a = 1;\n```\n');

    expect(first.text).toBe('Here:\n');
    expect(second.text).toBe('```ts\nconst a = 1;\n```\n');
  });

  it('releases an unclosed short fence when the answer ends', () => {
    const result = run(['```\n', 'const a = 1;\n']);

    expect(result).toEqual({ text: '```\nconst a = 1;\n', refused: false });
  });

  it('refuses an unclosed fence that is already too long', () => {
    const result = run([codeBlock(MAX_CODE_LINES + 1).replace(/```\n$/, '')]);

    expect(result.refused).toBe(true);
  });

  it('does not treat a fence marker with a language as prose', () => {
    const result = run(['```javascript\n', 'const a = 1;\n', '```']);

    expect(result.text).toBe('```javascript\nconst a = 1;\n```');
  });
});
