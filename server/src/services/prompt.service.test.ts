import { describe, expect, it } from 'vitest';
import { projectsData } from '../../../shared/data/projects';
import { buildSystemPrompt } from './prompt.service';

describe('buildSystemPrompt', () => {
  const prompt = buildSystemPrompt();

  it('includes every project highlight in the knowledge graph', () => {
    projectsData.forEach((project) => {
      project.highlights.forEach((highlight) => {
        expect(prompt).toContain(highlight);
      });
    });
  });

  it('includes every project stack as a tag line', () => {
    projectsData.forEach((project) => {
      expect(prompt).toContain(`Tech: ${project.tags.join(', ')}`);
    });
  });
});
