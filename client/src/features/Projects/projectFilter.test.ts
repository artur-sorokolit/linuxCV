import { describe, expect, it } from 'vitest';
import { filterProjects } from './projectFilter';

const projects = [
  { id: 'desk', kind: 'personal' as const },
  { id: 'grid', kind: 'work' as const },
  { id: 'game', kind: 'work' as const },
];

describe('filterProjects', () => {
  it('shows everything by default and one kind on request', () => {
    expect(filterProjects(projects, 'all')).toEqual(projects);
    expect(filterProjects(projects, 'work').map(({ id }) => id)).toEqual(['grid', 'game']);
    expect(filterProjects(projects, 'personal').map(({ id }) => id)).toEqual(['desk']);
  });
});
