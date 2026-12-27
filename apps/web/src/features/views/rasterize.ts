import { flagBox, SEAM_STROKE, shapes, type FlagDoc } from '@vexillographer/flag-core';

export const aspectOf = (doc: FlagDoc): number => {
  const { w, h } = flagBox(doc);
  return w / h;
};

/** Paint the flag to a canvas `width` pixels wide. */
export function rasterize(doc: FlagDoc, width: number): CanvasRenderingContext2D {
  const box = flagBox(doc);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.max(1, Math.round((width * box.h) / box.w));
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.scale(canvas.width / box.w, canvas.height / box.h);
  ctx.lineWidth = SEAM_STROKE;
  for (const { d, fill, role } of shapes(doc)) {
    const path = new Path2D(d);
    ctx.fillStyle = ctx.strokeStyle = fill;
    ctx.fill(path);
    if (role === 'field') ctx.stroke(path);
  }
  return ctx;
}

/** The flag as cloth: the three free edges have a hem, which also keeps a white flag apart from a white mat. */
export function sewn(doc: FlagDoc, width = 1024): CanvasRenderingContext2D {
  const ctx = rasterize(doc, width);
  const { width: w, height: h } = ctx.canvas;
  const deep = Math.max(1, Math.round(0.012 * h));
  ctx.resetTransform();
  ctx.fillStyle = 'rgb(0 0 0 / 0.11)';
  ctx.fillRect(0, 0, w - deep, deep);
  ctx.fillRect(0, h - deep, w - deep, deep);
  ctx.fillRect(w - deep, 0, deep, h);
  return ctx;
}

/** Whether the flag looks the same from behind, where hoist and fly trade places. */
export function sameBothSides(doc: FlagDoc): boolean {
  const ctx = rasterize(doc, 96);
  const { width, height } = ctx.canvas;
  const { data } = ctx.getImageData(0, 0, width, height);
  let different = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width / 2; x++) {
      const [a, b] = [(y * width + x) * 4, (y * width + width - 1 - x) * 4];
      if ([0, 1, 2].some((k) => Math.abs(data[a + k]! - data[b + k]!) > 40)) different++;
    }
  }
  // Curves and slanted edges fall on slightly different pixels from the other side.
  return different <= width * height * 0.004;
}
