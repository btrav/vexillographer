import type { Mesh } from './cloth';

/**
 * Draws the scene without WebGL: triangles filled point by point into an image, nearest on top. Fast enough
 * for one still, too slow for a film. The No wind view and the simple version of Waving use it.
 */

export interface Picture {
  readonly width: number;
  readonly height: number;
  /** Red, green, blue and alpha. */
  readonly data: Uint8ClampedArray;
}

/** Black cloth in the light is not black. This much is added to the lit side of dark colors. */
export const SHEEN = 0.115;

export function drawMeshes(target: Picture, matrix: ArrayLike<number>, meshes: ReadonlyArray<readonly [Mesh, Picture]>): void {
  const { width, height, data } = target;
  const depth = new Float32Array(width * height).fill(Infinity);
  for (const [mesh, image] of meshes) {
    const { position: p, uv, shade, index } = mesh;
    const count = p.length / 3;
    const [sx, sy, sz] = [new Float32Array(count), new Float32Array(count), new Float32Array(count)];
    for (let n = 0; n < count; n++) {
      const [x, y, z] = [p[n * 3]!, p[n * 3 + 1]!, p[n * 3 + 2]!];
      const at = (r: number) => matrix[r]! * x + matrix[r + 4]! * y + matrix[r + 8]! * z + matrix[r + 12]!;
      const w = at(3);
      sx[n] = (at(0) / w + 1) * 0.5 * width;
      sy[n] = (1 - at(1) / w) * 0.5 * height;
      sz[n] = at(2) / w;
    }
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t]!, index[t + 1]!, index[t + 2]!];
      const [ax, ay, bx, by, cx, cy] = [sx[a]!, sy[a]!, sx[b]!, sy[b]!, sx[c]!, sy[c]!];
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-6) continue;
      // Points go around the other way when a triangle shows its back.
      const side = area < 0 ? 0 : 1;
      const y1 = Math.min(height - 1, Math.floor(Math.max(ay, by, cy)));
      const x1 = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx)));
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
      for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)); y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const [px, py] = [x + 0.5, y + 0.5];
          const j = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / area;
          const k = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / area;
          const i = 1 - j - k;
          if (i < -1e-4 || j < -1e-4 || k < -1e-4) continue;
          const z = i * sz[a]! + j * sz[b]! + k * sz[c]!;
          const at = y * width + x;
          if (z >= depth[at]!) continue;
          depth[at] = z;
          const u = i * uv[a * 2]! + j * uv[b * 2]! + k * uv[c * 2]!;
          const v = i * uv[a * 2 + 1]! + j * uv[b * 2 + 1]! + k * uv[c * 2 + 1]!;
          const light = i * shade[a * 2 + side]! + j * shade[b * 2 + side]! + k * shade[c * 2 + side]!;
          const from = (Math.min(image.height - 1, (v * image.height) | 0) * image.width + Math.min(image.width - 1, (u * image.width) | 0)) * 4;
          const [red, green, blue] = [image.data[from]!, image.data[from + 1]!, image.data[from + 2]!];
          const dark = 1 - Math.max(red, green, blue) / 255;
          const sheen = 255 * SHEEN * dark ** 3 * Math.min(1, Math.max(0, (light - 0.55) / 0.45));
          data[at * 4] = red * light + sheen;
          data[at * 4 + 1] = green * light + sheen;
          data[at * 4 + 2] = blue * light + sheen;
          data[at * 4 + 3] = 255;
        }
      }
    }
  }
}
