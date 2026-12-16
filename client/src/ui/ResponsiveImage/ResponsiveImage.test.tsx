import { renderToStaticMarkup } from 'react-dom/server';
import type { Picture } from 'vite-imagetools';
import { describe, expect, it } from 'vitest';
import { ResponsiveImage } from './ResponsiveImage';

const picture: Picture = {
  sources: {
    avif: '/shot-480.avif 480w, /shot-960.avif 960w',
    webp: '/shot-480.webp 480w, /shot-960.webp 960w',
  },
  img: { src: '/shot-960.webp', w: 960, h: 600 },
};

const sizes = '(max-width: 767px) 100vw, 480px';

const markup = renderToStaticMarkup(
  <ResponsiveImage picture={picture} alt="Project screenshot" sizes={sizes} className="shot" />
);

describe('ResponsiveImage', () => {
  it('renders one source per format in the generated order so AVIF can come first', () => {
    expect(markup).toContain(
      `<source type="image/avif" srcSet="${picture.sources.avif}" sizes="${sizes}"/>`
    );
    expect(markup).toContain(
      `<source type="image/webp" srcSet="${picture.sources.webp}" sizes="${sizes}"/>`
    );
    expect(markup.indexOf('image/avif')).toBeLessThan(markup.indexOf('image/webp'));
  });

  it('reserves the image box up front so the window does not jump while it loads', () => {
    expect(markup).toContain('width="960"');
    expect(markup).toContain('height="600"');
  });

  it('falls back to a plain image with the description and styling', () => {
    expect(markup).toContain('src="/shot-960.webp"');
    expect(markup).toContain('alt="Project screenshot"');
    expect(markup).toContain('class="shot"');
  });
});
