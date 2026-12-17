import { describe, expect, it } from 'vitest';
import { centeredDragBounds } from './dragBounds';

describe('centeredDragBounds', () => {
  it('lets a centred window move until each edge touches the work area', () => {
    expect(centeredDragBounds({ width: 1920, height: 1008 }, { width: 800, height: 550 })).toEqual({
      left: -560,
      right: 560,
      top: -229,
      bottom: 229,
    });
  });

  it('pins a window that is larger than the work area', () => {
    expect(centeredDragBounds({ width: 600, height: 400 }, { width: 800, height: 550 })).toEqual({
      left: -0,
      right: 0,
      top: -0,
      bottom: 0,
    });
  });
});
