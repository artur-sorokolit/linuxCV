import { describe, expect, it } from 'vitest';
import { suggestedLocale } from './suggestedLocale';

describe('suggestedLocale', () => {
  it('suggests the translation that matches the browser language', () => {
    expect(suggestedLocale(['uk-UA', 'en-GB'], 'en')).toBe('uk');
    expect(suggestedLocale(['en-US'], 'uk')).toBe('en');
  });

  it('skips browser languages the site is not translated into', () => {
    expect(suggestedLocale(['de-DE', 'uk'], 'en')).toBe('uk');
    expect(suggestedLocale(['de-DE', 'fr'], 'en')).toBeNull();
  });

  it('skips translations that are not offered in the switcher', () => {
    expect(suggestedLocale(['ru-RU', 'uk'], 'en')).toBe('uk');
    expect(suggestedLocale(['ru'], 'en')).toBeNull();
  });

  it('suggests nothing when the visitor already reads their preferred language', () => {
    expect(suggestedLocale(['uk', 'ru'], 'uk')).toBeNull();
    expect(suggestedLocale(['en-GB'], 'en')).toBeNull();
  });
});
