declare module '*&as=picture' {
  import type { Picture } from 'vite-imagetools';

  const picture: Picture;
  export default picture;
}

declare module '*&format=webp' {
  const url: string;
  export default url;
}
