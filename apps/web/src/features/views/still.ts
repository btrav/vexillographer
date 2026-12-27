import { createCloth, lightCloth, shapeCloth, type Moment } from './cloth';
import { drawMeshes, type Picture } from './draw';
import { createPole, lightPole, viewMatrix, type Framing } from './scene';

/** The pole takes its color from the text color of the element it is drawn in, so that it follows the mat. */
export const poleColor = (element: Element): [number, number, number] =>
  (getComputedStyle(element).color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) as [number, number, number];

/** Draw one moment of the scene, without WebGL. `sharp` is the number of points per CSS pixel. */
export function drawStill(canvas: HTMLCanvasElement, flag: CanvasRenderingContext2D, moment: Moment, turn: number, framing: Framing, sharp: number): void {
  const [width, height] = [Math.round(canvas.clientWidth * sharp), Math.round(canvas.clientHeight * sharp)];
  if (!width || !height) return;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const { width: w, height: h } = flag.canvas;
  const cloth = createCloth(w / h);
  shapeCloth(cloth, moment);
  lightCloth(cloth, turn);
  const pole = createPole();
  lightPole(pole, turn);
  const paint: Picture = { width: 1, height: 1, data: new Uint8ClampedArray([...poleColor(canvas), 255]) };
  const image = ctx.createImageData(width, height);
  drawMeshes(image, viewMatrix(framing, turn, width, height), [[pole, paint], [cloth, flag.getImageData(0, 0, w, h)]]);
  ctx.putImageData(image, 0, 0);
}
