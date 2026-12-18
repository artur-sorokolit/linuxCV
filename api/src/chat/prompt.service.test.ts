import { describe, expect, it } from 'vitest';
import { buildSystemPrompt } from './prompt.service';
import { englishSiteContent } from './siteContent';

describe('buildSystemPrompt', () => {
  const prompt = buildSystemPrompt();
  const content = englishSiteContent();

  it('introduces Artur with the English profile from the content files', () => {
    expect(prompt).toContain(`- Name: ${content.profile.name}`);
    expect(prompt).toContain(`- Role: ${content.profile.role}`);
    content.profile.extendedBio.forEach((paragraph) => expect(prompt).toContain(paragraph));
  });

  it('includes every job with its period and highlights', () => {
    content.experience.forEach((job) => {
      expect(prompt).toContain(`${job.company} (${job.period}) | ${job.title}`);
      job.highlights.forEach((highlight) => expect(prompt).toContain(highlight));
    });
  });

  it('includes every project highlight in the knowledge graph', () => {
    content.projects.forEach((project) => {
      project.highlights.forEach((highlight) => {
        expect(prompt).toContain(highlight);
      });
    });
  });

  it('includes every project stack as a tag line', () => {
    content.projects.forEach((project) => {
      expect(prompt).toContain(`Tech: ${project.tags.join(', ')}`);
    });
  });

  it('names course levels in readable English', () => {
    expect(prompt).toContain('Python (Advanced)');
  });

  it('answers in the language of the question, Russian included', () => {
    expect(prompt).toContain("Respond in the same language as the user's inquiry");
    expect(prompt).not.toMatch(/never use the Russian language/i);
  });
});
