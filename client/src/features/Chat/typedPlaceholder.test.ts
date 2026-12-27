import { describe, expect, it } from 'vitest';
import { typedPlaceholder } from './typedPlaceholder';

const questions = ['Hey', 'Go'];
const typed = 3 * 40;
const held = typed + 1600;
const erased = held + 3 * 20;

describe('typedPlaceholder', () => {
  it('types the first question letter by letter', () => {
    expect(typedPlaceholder(questions, 0)).toBe('');
    expect(typedPlaceholder(questions, 40)).toBe('H');
    expect(typedPlaceholder(questions, typed)).toBe('Hey');
  });

  it('holds the finished question, then erases it twice as fast', () => {
    expect(typedPlaceholder(questions, held - 1)).toBe('Hey');
    expect(typedPlaceholder(questions, held + 20)).toBe('He');
    expect(typedPlaceholder(questions, erased)).toBe('');
  });

  it('moves on to the next question and starts over after the last one', () => {
    expect(typedPlaceholder(questions, erased + 80)).toBe('Go');
    const wholeRound = erased + 2 * 40 + 1600 + 2 * 20;
    expect(typedPlaceholder(questions, wholeRound + 40)).toBe('H');
  });

  it('stays empty without questions', () => {
    expect(typedPlaceholder([], 500)).toBe('');
  });
});
