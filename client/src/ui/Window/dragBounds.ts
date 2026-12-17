export type Size = { width: number; height: number };

export type DragBounds = { left: number; right: number; top: number; bottom: number };

export const centeredDragBounds = (area: Size, window: Size): DragBounds => {
  const horizontal = Math.max(0, (area.width - window.width) / 2);
  const vertical = Math.max(0, (area.height - window.height) / 2);
  return { left: -horizontal, right: horizontal, top: -vertical, bottom: vertical };
};
