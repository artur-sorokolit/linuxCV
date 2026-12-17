import type { HtmlTagDescriptor } from 'vite';
import { describe, expect, it } from 'vitest';
import { buildHeadTags } from './headTags';
import type { SiteMetadata } from './siteMetadata';

const metadata: SiteMetadata = {
  title: 'Jane Doe - Staff Engineer',
  description: 'Builds reliable systems.',
  url: 'https://example.test/',
  locale: 'uk',
  alternates: [
    { hreflang: 'en', href: 'https://example.test/' },
    { hreflang: 'uk', href: 'https://example.test/uk/' },
    { hreflang: 'x-default', href: 'https://example.test/' },
  ],
  image: { url: 'https://example.test/og-image.jpg', width: 1200, height: 630, alt: 'Jane Doe' },
};

const jsonLd = { '@type': 'Person', name: 'Jane </script><script>alert(1)</script>' };

const tags = buildHeadTags(metadata, jsonLd);

const attributeOf = (tag: string, key: string, value: string, attribute: string) =>
  tags.find((candidate) => candidate.tag === tag && candidate.attrs?.[key] === value)?.attrs?.[
    attribute
  ];

const metaContent = (key: 'name' | 'property', value: string) =>
  attributeOf('meta', key, value, 'content');

describe('buildHeadTags', () => {
  it('sets the page title', () => {
    expect(tags).toContainEqual(
      expect.objectContaining({ tag: 'title', children: metadata.title })
    );
  });

  it('gives search engines a description and the canonical address', () => {
    expect(metaContent('name', 'description')).toBe(metadata.description);
    expect(attributeOf('link', 'rel', 'canonical', 'href')).toBe(metadata.url);
  });

  it('builds a large link preview for LinkedIn, Telegram and other Open Graph readers', () => {
    expect(metaContent('property', 'og:type')).toBe('website');
    expect(metaContent('property', 'og:title')).toBe(metadata.title);
    expect(metaContent('property', 'og:description')).toBe(metadata.description);
    expect(metaContent('property', 'og:url')).toBe(metadata.url);
    expect(metaContent('property', 'og:image')).toBe(metadata.image.url);
    expect(metaContent('property', 'og:image:width')).toBe('1200');
    expect(metaContent('property', 'og:image:height')).toBe('630');
    expect(metaContent('property', 'og:image:alt')).toBe(metadata.image.alt);
    expect(metaContent('name', 'twitter:card')).toBe('summary_large_image');
  });

  it('links every translation of the page for search engines', () => {
    expect(attributeOf('link', 'hreflang', 'uk', 'href')).toBe('https://example.test/uk/');
    expect(attributeOf('link', 'hreflang', 'x-default', 'href')).toBe('https://example.test/');
  });

  it('tells Open Graph readers the page language and its other languages', () => {
    expect(metaContent('property', 'og:locale')).toBe('uk_UA');
    expect(
      tags
        .filter((tag) => tag.attrs?.property === 'og:locale:alternate')
        .map((tag) => tag.attrs?.content)
    ).toEqual(['en_GB', 'ru_RU']);
  });

  it('colours the browser chrome like the desktop background', () => {
    expect(metaContent('name', 'theme-color')).toBe('#05080f');
  });

  it('embeds the structured data so it cannot close its own script tag', () => {
    const script = tags.find(
      (tag): tag is HtmlTagDescriptor & { children: string } =>
        tag.attrs?.type === 'application/ld+json' && typeof tag.children === 'string'
    );
    expect(script?.children).not.toContain('</script>');
    expect(JSON.parse(script?.children ?? '')).toEqual(jsonLd);
  });

  it('leaves structured data out when the page has none', () => {
    expect(buildHeadTags(metadata).some((tag) => tag.tag === 'script')).toBe(false);
  });
});
