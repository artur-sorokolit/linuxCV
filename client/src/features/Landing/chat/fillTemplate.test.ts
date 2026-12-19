import { describe, expect, it } from 'vitest';
import { fillTemplate, shortCompanyName } from './fillTemplate';

describe('fillTemplate', () => {
  it('puts the values in place of their names', () => {
    expect(fillTemplate('Ask about {subject}…', { subject: 'UITOP' })).toBe('Ask about UITOP…');
  });

  it('fills a name used twice', () => {
    expect(fillTemplate('{a} and {a}', { a: 'x' })).toBe('x and x');
  });

  it('refuses a template that names a value nobody gave', () => {
    expect(() => fillTemplate('about {subject}', {})).toThrow('subject');
  });
});

describe('shortCompanyName', () => {
  it('drops the description in brackets', () => {
    expect(shortCompanyName('UITOP (B2B software development & product design)')).toBe('UITOP');
  });

  it('keeps a plain name as it is', () => {
    expect(shortCompanyName('Realis')).toBe('Realis');
    expect(shortCompanyName('Independent / Contract')).toBe('Independent / Contract');
  });
});
