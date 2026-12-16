import type { Picture } from 'vite-imagetools';
import {
  projectsData as sharedProjectsData,
  type Project as ProjectData,
} from '@shared/data/projects';
import avatarImg from '@/shared/assets/images/avatar.svg';
import realisImg from '@/shared/assets/images/Realis.svg';
import project1Img from '@/shared/assets/images/projects1.png?w=480;960&format=avif;webp&as=picture';
import project2Img from '@/shared/assets/images/projects2.png?w=480;960&format=avif;webp&as=picture';
import project3Img from '@/shared/assets/images/projects3.png?w=480;960&format=avif;webp&as=picture';
import graintrackImg from '@/shared/assets/images/Graintrack.svg';
import bottleImg from '@/shared/assets/images/bottle.png';

export type Project = ProjectData & { image?: Picture };

const logoMap: Record<string, string> = {
  linuxcv: avatarImg,
  Graintrack: graintrackImg,
  Realis: realisImg,
  Bottle: bottleImg,
};

const imageMap: Partial<Record<string, Picture>> = {
  linuxcv: project1Img,
  Graintrack: project3Img,
  Realis: project2Img,
};

export const projectsData: Project[] = sharedProjectsData.map((p) => ({
  ...p,
  logo: logoMap[p.id] || '',
  image: imageMap[p.id],
}));
