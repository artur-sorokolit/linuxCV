import { useEffect, useRef } from 'react';
import { dotState, pointerRadius, type Dot, type Wave } from '../effects/dotField';
import './DotGrid.css';

const spacing = 22;
const baseAlpha = 0.12;
const dotRadius = 1;
const glowRadius = 1.6;
const accent = '67, 56, 202';

const gridDots = (width: number, height: number): Dot[] =>
  Array.from({ length: Math.ceil(height / spacing) }, (_, row) =>
    Array.from({ length: Math.ceil(width / spacing) }, (_, column) => ({
      x: column * spacing + spacing / 2,
      y: row * spacing + spacing / 2,
    }))
  ).flat();

const canAnimate = () =>
  window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches;

export const DotGrid = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) {
      return;
    }

    let dots: Dot[] = [];
    let pointer: Dot | null = null;
    let wave: Wave | null = null;
    let frame = 0;

    const draw = (now: number) => {
      frame = 0;
      context.clearRect(0, 0, canvas.width, canvas.height);
      dots.forEach((dot) => {
        const { x, y, glow } = dotState(dot, pointer, wave, now);
        context.fillStyle = `rgba(${accent}, ${baseAlpha + glow * 0.5})`;
        context.beginPath();
        context.arc(x, y, dotRadius + glow * (glowRadius - dotRadius), 0, Math.PI * 2);
        context.fill();
      });
      if (pointer || wave) {
        frame = requestAnimationFrame(draw);
      }
    };

    const requestDraw = () => {
      if (!frame) {
        frame = requestAnimationFrame(draw);
      }
    };

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      dots = gridDots(width, height);
      requestDraw();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    if (!canAnimate()) {
      return () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
      };
    }

    const pointInCanvas = (event: PointerEvent): Dot | null => {
      const rect = canvas.getBoundingClientRect();
      const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const isInside = point.x >= -pointerRadius && point.x <= rect.width + pointerRadius;
      return isInside && point.y >= -pointerRadius && point.y <= rect.height + pointerRadius
        ? point
        : null;
    };

    const follow = (event: PointerEvent) => {
      pointer = pointInCanvas(event);
      requestDraw();
    };

    const startWave = (event: PointerEvent) => {
      const origin = pointInCanvas(event);
      wave = origin && { ...origin, startedAt: performance.now() };
      requestDraw();
    };

    window.addEventListener('pointermove', follow);
    window.addEventListener('pointerdown', startWave);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('pointerdown', startWave);
    };
  }, []);

  return <canvas ref={canvasRef} className="dot-grid" aria-hidden="true" />;
};
