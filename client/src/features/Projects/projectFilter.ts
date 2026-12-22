import type { ProjectKind } from '@shared/data/desktop';

export type ProjectFilter = 'all' | ProjectKind;

export const projectFilters: readonly ProjectFilter[] = ['all', 'work', 'personal'];

export const filterProjects = <T extends { kind: ProjectKind }>(
  projects: T[],
  filter: ProjectFilter
): T[] => (filter === 'all' ? projects : projects.filter(({ kind }) => kind === filter));
