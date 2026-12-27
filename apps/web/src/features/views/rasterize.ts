import { flagBox, render, type FlagDoc } from '@vexillographer/flag-core';

export const aspectOf = (doc: FlagDoc): number => {
  const { w, h } = flagBox(doc);
  return w / h;
};

/** The flag as an image URL, for CSS backgrounds and `Image`. It fills whatever box it is given exactly. */
export const flagDataUrl = (doc: FlagDoc, width = 1024): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(render(doc, { width }).replace('<svg ', '<svg preserveAspectRatio="none" '))}`;

/** Draw the flag to a canvas `width` pixels wide. */
export async function rasterize(doc: FlagDoc, width = 1024): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.src = flagDataUrl(doc, width);
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round(width / aspectOf(doc));
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}
