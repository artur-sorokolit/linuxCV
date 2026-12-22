import type { Picture } from 'vite-imagetools';
import avatarImg from '@/shared/assets/images/avatar.svg';
import bottleImg from '@/shared/assets/images/bottle.png?w=96&format=webp';
import graintrackImg from '@/shared/assets/images/Graintrack.svg';
import project1Img from '@/shared/assets/images/projects1.png?w=480;960&format=avif;webp&as=picture';
import project2Img from '@/shared/assets/images/projects2.png?w=480;960&format=avif;webp&as=picture';
import project3Img from '@/shared/assets/images/projects3.png?w=480;960&format=avif;webp&as=picture';
import realisImg from '@/shared/assets/images/Realis.svg';

type ProjectVisuals = { logo?: string; screenshot?: Picture };

export const projectVisuals: Partial<Record<string, ProjectVisuals>> = {
  linuxcv: { logo: avatarImg, screenshot: project1Img },
  graintrack: { logo: graintrackImg, screenshot: project3Img },
  realis: { logo: realisImg, screenshot: project2Img },
  bottle: { logo: bottleImg },
};
