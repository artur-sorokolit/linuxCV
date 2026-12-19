export interface Dot {
  x: number;
  y: number;
}

export interface Wave extends Dot {
  startedAt: number;
}

export interface DotState extends Dot {
  glow: number;
}

export const pointerRadius = 120;
const pointerPush = 10;
const waveSpeed = 400;
const waveWidth = 70;
const waveDuration = 1200;
const wavePush = 8;

const distanceBetween = (from: Dot, to: Dot) => Math.hypot(to.x - from.x, to.y - from.y);

const pushAwayFrom = (origin: Dot, dot: Dot, amount: number): Dot => {
  const distance = distanceBetween(origin, dot);
  return distance === 0
    ? { x: 0, y: 0 }
    : { x: ((dot.x - origin.x) / distance) * amount, y: ((dot.y - origin.y) / distance) * amount };
};

const pointerEffect = (dot: Dot, pointer: Dot | null) => {
  const closeness = pointer ? Math.max(0, 1 - distanceBetween(pointer, dot) / pointerRadius) : 0;
  return {
    glow: closeness,
    push: pointer ? pushAwayFrom(pointer, dot, pointerPush * closeness) : { x: 0, y: 0 },
  };
};

const waveEffect = (dot: Dot, wave: Wave | null, now: number) => {
  const elapsed = wave ? now - wave.startedAt : waveDuration;
  if (!wave || elapsed >= waveDuration) {
    return { glow: 0, push: { x: 0, y: 0 } };
  }
  const offCrest = Math.abs(distanceBetween(wave, dot) - (waveSpeed * elapsed) / 1000);
  const strength = Math.max(0, 1 - offCrest / waveWidth) * (1 - elapsed / waveDuration);
  return { glow: strength, push: pushAwayFrom(wave, dot, wavePush * strength) };
};

export const dotState = (
  dot: Dot,
  pointer: Dot | null,
  wave: Wave | null,
  now: number
): DotState => {
  const fromPointer = pointerEffect(dot, pointer);
  const fromWave = waveEffect(dot, wave, now);
  return {
    x: dot.x + fromPointer.push.x + fromWave.push.x,
    y: dot.y + fromPointer.push.y + fromWave.push.y,
    glow: Math.min(1, fromPointer.glow + fromWave.glow),
  };
};
