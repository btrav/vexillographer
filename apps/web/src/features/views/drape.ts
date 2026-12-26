/**
 * A flag hanging limp, as a 2D drawing. The hoist stays on the pole; the rest gathers into upright
 * pleats and slides down, so that the top edge falls away from the upper corner and the fly
 * corner ends up lowest. The cloth is drawn as many thin columns, farthest first.
 */

/** Sizes in flag heights. */
export interface DrapeSize {
  width: number;
  height: number;
}

const POLE = 0.035;
const TOP = 0.09;
const COLUMNS = 420;

const drop = (aspect: number) => 0.42 + 0.12 * aspect;
const spread = (aspect: number) => 0.24 + 0.24 * aspect;

export const drapeSize = (aspect: number): DrapeSize => ({
  width: POLE * 2 + spread(aspect) + 0.12,
  height: TOP + 1 + drop(aspect) + 0.16,
});

interface Point {
  /** Top and bottom of the thread at this distance from the hoist. */
  topX: number;
  topY: number;
  bottomX: number;
  bottomY: number;
  /** Toward the viewer. */
  depth: number;
}

/** Where the upright thread `s` (0 at the hoist, 1 at the fly) of the cloth hangs. */
function thread(s: number, aspect: number): Point {
  const pleats = 1.1 + 1.25 * aspect;
  const angle = 2 * Math.PI * pleats * s;
  const width = spread(aspect);
  // Pleats deepen away from the pole, and each one folds back over the last.
  const open = Math.min(1, s * 5);
  const fold = 0.088 * open * Math.sin(angle) + 0.018 * open * Math.sin(angle * 1.9 + 1);
  const depth = open * Math.cos(angle);
  const fall = drop(aspect) * (1 - (1 - s) ** 1.7);
  const x = width * s ** 0.9;
  return {
    // The pleats are pinched together at the top corner and fan out below.
    topX: x * 0.72 + fold * 0.55,
    topY: fall + 0.012 * depth,
    bottomX: x + fold,
    // The hem is seen a little from below: folds nearer the viewer hang lower.
    bottomY: 1 + fall * 0.9 + 0.03 * depth,
    depth,
  };
}

/** Draw pole and cloth. `scale` is the number of canvas pixels per flag height. */
export function drawDrape(ctx: CanvasRenderingContext2D, flag: HTMLCanvasElement, scale: number): void {
  const aspect = flag.width / flag.height;
  const { width, height } = drapeSize(aspect);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = '#2B2B2B';
  ctx.beginPath();
  ctx.roundRect(POLE * 0.5, 0.03, POLE, height - 0.03, POLE / 2);
  ctx.arc(POLE, 0.035, 0.033, 0, Math.PI * 2);
  ctx.fill();

  const columns = Array.from({ length: COLUMNS }, (_, i) => {
    const a = thread(i / COLUMNS, aspect);
    const b = thread((i + 1) / COLUMNS, aspect);
    return { i, a, b, depth: (a.depth + b.depth) / 2 };
  }).sort((p, q) => p.depth - q.depth);

  const left = POLE * 1.5;
  for (const { i, a, b, depth } of columns) {
    // Overlap the next column slightly, in the direction this one runs, to close the seams.
    const forward = b.topX + b.bottomX >= a.topX + a.bottomX ? 1 : -1;
    const lap = (0.8 / scale) * forward;
    const outline = () => {
      ctx.beginPath();
      ctx.moveTo(left + a.topX, TOP + a.topY);
      ctx.lineTo(left + b.topX + lap, TOP + b.topY);
      ctx.lineTo(left + b.bottomX + lap, TOP + b.bottomY);
      ctx.lineTo(left + a.bottomX, TOP + a.bottomY);
      ctx.closePath();
    };
    ctx.save();
    outline();
    ctx.clip();
    // Map the column of the flag onto the slanted strip. The source runs from 0 to 1 both ways.
    const run = Math.max(Math.abs(b.topX - a.topX), Math.abs(b.bottomX - a.bottomX)) * forward + lap;
    ctx.transform(run, b.topY - a.topY, a.bottomX - a.topX, a.bottomY - a.topY, left + a.topX, TOP + a.topY);
    const step = flag.width / COLUMNS;
    ctx.drawImage(flag, Math.min(i * step, flag.width - 1), 0, Math.max(1, step), flag.height, -0.1, -0.02, 1.2, 1.04);
    ctx.restore();

    // Light comes from the left: the near side of each fold is bright, and its far edge and the cloth
    // tucked behind it fall into shadow.
    const turn = (b.depth - a.depth) * COLUMNS * 0.07;
    const light = 0.62 + 0.28 * depth + 0.4 * Math.max(-1, Math.min(1, turn)) - (forward < 0 ? 0.35 : 0);
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0, Math.min(0.6, (1 - light) * 0.5)).toFixed(3)})`;
    outline();
    ctx.fill();
  }
}
