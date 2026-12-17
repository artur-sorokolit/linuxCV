import { useMemo } from 'react';
import type { Picture } from 'vite-imagetools';
import type { Project as ProjectData } from '@shared/data/projects';
import { useI18n } from '@/i18n/I18nContext';
import avatarImg from '@/shared/assets/images/avatar.svg';
import realisImg from '@/shared/assets/images/Realis.svg';
import project1Img from '@/shared/assets/images/projects1.png?w=480;960&format=avif;webp&as=picture';
import project2Img from '@/shared/assets/images/projects2.png?w=480;960&format=avif;webp&as=picture';
import project3Img from '@/shared/assets/images/projects3.png?w=480;960&format=avif;webp&as=picture';
import graintrackImg from '@/shared/assets/images/Graintrack.svg';
import bottleImg from '@/shared/assets/images/bottle.png?w=96&format=webp';

export type Project = ProjectData & { logo: string; image?: Picture };

const logoMap: Record<string, string> = {
  linuxcv: avatarImg,
  graintrack: graintrackImg,
  realis: realisImg,
  bottle: bottleImg,
};

const imageMap: Partial<Record<string, Picture>> = {
  linuxcv: project1Img,
  graintrack: project3Img,
  realis: project2Img,
};

export const useProjects = (): Project[] => {
  const { content } = useI18n();
  return useMemo(
    () =>
      content.projects.map((project) => ({
        ...project,
        logo: logoMap[project.id] ?? '',
        image: imageMap[project.id],
      })),
    [content.projects]
  );
};
