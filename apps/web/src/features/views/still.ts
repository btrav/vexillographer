import { createCloth, lightCloth, shapeCloth, type Moment } from './cloth';
import { drawMeshes, SHEEN, shrink, type Picture } from './draw';
import { EVENING_SHEEN, eveningPoints } from './evening';
import { createPole, lightPole, viewMatrix, type Framing } from './scene';

/** The pole takes its color from the text color of the element it is drawn in, so that it follows the mat. */
export const poleColor = (element: Element): [number, number, number] =>
  (getComputedStyle(element).color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) as [number, number, number];

/** Draw one moment of the scene, without WebGL, at the pixels of the screen. */
export function drawStill(canvas: HTMLCanvasElement, flag: CanvasRenderingContext2D, moment: Moment, turn: number, framing: Framing, evening = false): void {
  const [width, height] = [Math.round(canvas.clientWidth * window.devicePixelRatio), Math.round(canvas.clientHeight * window.devicePixelRatio)];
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
  const times = window.devicePixelRatio < 2 ? 3 : 2;
  const large = { width: width * times, height: height * times, data: new Uint8ClampedArray(width * height * times * times * 4) };
  const picture = flag.getImageData(0, 0, w, h);
  if (evening) eveningPoints(picture.data);
  drawMeshes(large, viewMatrix(framing, turn, width, height), [[pole, paint], [cloth, picture]], evening ? SHEEN * EVENING_SHEEN : SHEEN);
  const image = ctx.createImageData(width, height);
  shrink(large, image, times);
  ctx.putImageData(image, 0, 0);
}
