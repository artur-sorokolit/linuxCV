import { describe, expect, it } from 'vitest';
import { dotState, type Dot } from './dotField';

const dot: Dot = { x: 100, y: 100 };
const calm = { x: 100, y: 100, glow: 0 };

describe('dotState', () => {
  it('leaves a dot alone when nothing is near it', () => {
    expect(dotState(dot, null, null, 0)).toEqual(calm);
    expect(dotState(dot, { x: 400, y: 100 }, null, 0)).toEqual(calm);
  });

  it('lights a dot up when the pointer is close', () => {
    expect(dotState(dot, { x: 80, y: 100 }, null, 0).glow).toBeGreaterThan(0);
  });

  it('lights up the nearer dot more', () => {
    const near = dotState(dot, { x: 90, y: 100 }, null, 0).glow;
    const far = dotState(dot, { x: 10, y: 100 }, null, 0).glow;
    expect(near).toBeGreaterThan(far);
  });

  it('pushes a dot away from the pointer', () => {
    const pushed = dotState(dot, { x: 80, y: 100 }, null, 0);
    expect(pushed.x).toBeGreaterThan(100);
    expect(pushed.y).toBeCloseTo(100);
  });

  it('sends a soft wave outwards from a click and lets it fade out', () => {
    const wave = { x: 0, y: 100, startedAt: 0 };
    const crest = dotState(dot, null, wave, 250);
    expect(crest.x).toBeGreaterThan(100);
    expect(crest.glow).toBeGreaterThan(0);
    expect(dotState(dot, null, wave, 5000)).toEqual(calm);
  });
});
