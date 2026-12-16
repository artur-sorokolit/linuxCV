import type { Picture } from 'vite-imagetools';
import './ResponsiveImage.css';

interface ResponsiveImageProps {
  picture: Picture;
  alt: string;
  sizes: string;
  className: string;
}

export const ResponsiveImage = ({ picture, alt, sizes, className }: ResponsiveImageProps) => (
  <picture className="responsive-image">
    {Object.entries(picture.sources).map(([format, srcSet]) => (
      <source key={format} type={`image/${format}`} srcSet={srcSet} sizes={sizes} />
    ))}
    <img
      src={picture.img.src}
      width={picture.img.w}
      height={picture.img.h}
      alt={alt}
      className={className}
      decoding="async"
    />
  </picture>
);
