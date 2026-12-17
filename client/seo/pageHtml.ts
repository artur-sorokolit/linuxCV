import type { HtmlTagDescriptor } from 'vite';

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const serializeAttributes = (attrs: HtmlTagDescriptor['attrs']) =>
  Object.entries(attrs ?? {})
    .map(([name, value]) => ` ${name}="${escapeHtml(String(value))}"`)
    .join('');

const serializeChildren = (tag: HtmlTagDescriptor) => {
  if (typeof tag.children !== 'string') {
    return null;
  }
  return tag.tag === 'script' ? tag.children : escapeHtml(tag.children);
};

const serializeTag = (tag: HtmlTagDescriptor) => {
  const opening = `<${tag.tag}${serializeAttributes(tag.attrs)}>`;
  const children = serializeChildren(tag);
  return children === null ? opening : `${opening}${children}</${tag.tag}>`;
};

export const fileNameForPath = (path: string): string =>
  path.endsWith('/') ? `${path.slice(1)}index.html` : `${path.slice(1)}.html`;

export const serializeHeadTags = (tags: HtmlTagDescriptor[]): string =>
  tags.map((tag) => `    ${serializeTag(tag)}`).join('\n');

export const buildPageHtml = (
  template: string,
  appHtml: string,
  headHtml: string,
  lang = 'en'
): string =>
  template
    .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`)
    .replace(/\n\s*<\/head>/, `\n${headHtml}\n  </head>`);
