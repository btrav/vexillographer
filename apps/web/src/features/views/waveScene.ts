import {
  BufferAttribute, BufferGeometry, Camera, CanvasTexture, DataTexture, DoubleSide, DynamicDrawUsage, LinearMipmapLinearFilter, Matrix4, Mesh as Object3D,
  Scene, ShaderMaterial, WebGLRenderer, type Texture,
} from 'three';
import { createBreeze } from './breeze';
import { createCloth, lightCloth, shapeCloth, type Mesh } from './cloth';
import { SHEEN } from './draw';
import { EVENING_GLSL, EVENING_SHEEN } from './evening';
import { BEHIND, createPole, frameScene, FRONT, lightPole, viewMatrix } from './scene';

/**
 * The only module that imports three.js. WavingView loads it on demand, which keeps the library
 * in a chunk of its own. The shape, the light and the view come from the modules it shares with the still drawing.
 */

const placing = /* glsl */ `
  uniform mat4 uView;
  attribute vec2 shade;
  // Centroid: at the rim of a fold, plain varyings are read from outside the cloth and leave dark hairlines.
  centroid varying vec2 vUv;
  centroid varying vec2 vShade;
  void main() {
    vUv = uv;
    vShade = shade;
    gl_Position = uView * vec4(position, 1.0);
  }
`;

const shading = /* glsl */ `
  uniform sampler2D uImage;
  uniform float uEvening;
  centroid varying vec2 vUv;
  centroid varying vec2 vShade;
  ${EVENING_GLSL}
  void main() {
    // Seen from behind, the same texture coordinates give the mirrored flag, as on real cloth.
    float light = gl_FrontFacing ? vShade.x : vShade.y;
    vec3 color = evening(texture2D(uImage, vUv).rgb, uEvening);
    float dark = 1.0 - max(color.r, max(color.g, color.b));
    float sheen = ${SHEEN} * mix(1.0, ${EVENING_SHEEN}, uEvening) * dark * dark * dark * clamp((light - 0.55) / 0.45, 0.0, 1.0);
    gl_FragColor = vec4(color * light + sheen, 1.0);
  }
`;

/** Seconds to walk around the pole. */
const WALK = 0.7;
/** If frames take longer than this for a second, draw fewer pixels. */
const SLOW = 0.024;

export interface WaveScene {
  readonly canvas: HTMLCanvasElement;
  setFlag(image: HTMLCanvasElement): void;
  setPole(color: readonly [number, number, number]): void;
  /** Evening light on the cloth. The pole has a color of its own for it. */
  setEvening(on: boolean): void;
  /** 1 to 10. */
  setWind(force: number): void;
  setPlaying(playing: boolean): void;
  setReverse(reverse: boolean): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

/** Throws when WebGL is not available. `onLost` runs if the browser takes the context away later. */
export function createWaveScene(force: number, reverse: boolean, onLost: () => void): WaveScene {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  const scene = new Scene();
  const camera = new Camera();
  const view = new Matrix4();

  const add = (mesh: Mesh, texture: Texture | null, uEvening = { value: 0 }) => {
    const geometry = new BufferGeometry();
    for (const [name, size] of [['position', 3], ['uv', 2], ['shade', 2]] as const) {
      geometry.setAttribute(name, new BufferAttribute(mesh[name], size).setUsage(DynamicDrawUsage));
    }
    geometry.setIndex(new BufferAttribute(mesh.index, 1));
    const material = new ShaderMaterial({
      uniforms: { uView: { value: view }, uImage: { value: texture }, uEvening },
      vertexShader: placing,
      fragmentShader: shading,
      side: DoubleSide,
    });
    const object = new Object3D(geometry, material);
    object.frustumCulled = false;
    scene.add(object);
    return { mesh, geometry, material, object };
  };
  const drop = ({ geometry, material, object }: ReturnType<typeof add>) => {
    scene.remove(object);
    geometry.dispose();
    material.dispose();
  };

  const poleShape = createPole();
  const paint = new DataTexture(new Uint8Array([43, 43, 43, 255]), 1, 1);
  paint.needsUpdate = true;
  const pole = add(poleShape, paint);
  const evening = { value: 0 };
  let cloth = createCloth(1.5);
  let flag: ReturnType<typeof add> | undefined;
  let picture: CanvasTexture | undefined;

  const breeze = createBreeze(force);
  let target = force;
  let playing = false;
  let inSight = true;
  /** 0 in front, 1 behind. */
  let side = reverse ? 1 : 0;
  let goal = side;
  let width = 1;
  let height = 1;
  let frame = 0;
  let last = 0;
  let slow = 0;

  const draw = () => {
    const eased = side * side * (3 - 2 * side);
    const turn = FRONT + (BEHIND - FRONT) * eased;
    shapeCloth(cloth, breeze.now);
    lightCloth(cloth, turn);
    lightPole(poleShape, turn);
    // Halfway around, the pole is nearest; a step back keeps its top in the picture.
    const { tall, x, y } = frameScene(cloth.aspect, width, height);
    viewMatrix({ tall: tall * (1 + 0.25 * Math.sin(Math.PI * eased)), x, y }, turn, width, height, view.elements);
    for (const part of [pole, flag]) {
      if (!part) continue;
      part.geometry.attributes.position!.needsUpdate = true;
      part.geometry.attributes.shade!.needsUpdate = true;
    }
    renderer.render(scene, camera);
  };

  const tick = (time: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((time - last) / 1000, 0.1);
    last = time;
    slow = dt > SLOW ? slow + dt : 0;
    if (slow > 1 && renderer.getPixelRatio() > 1.5) {
      renderer.setPixelRatio(1.5);
      renderer.setSize(width, height, false);
    }
    breeze.blow(dt, target);
    side = goal > side ? Math.min(goal, side + dt / WALK) : Math.max(goal, side - dt / WALK);
    draw();
  };

  /** Run while playing in sight; otherwise show one up-to-date still. */
  const update = () => {
    const run = playing && inSight && !document.hidden;
    if (run && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run) {
      cancelAnimationFrame(frame);
      frame = 0;
      side = goal;
      if (!document.hidden) draw();
    }
  };
  const lost = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  const sight = new IntersectionObserver(([entry]) => {
    inSight = entry!.isIntersecting;
    update();
  });
  sight.observe(canvas);
  document.addEventListener('visibilitychange', update);
  canvas.addEventListener('webglcontextlost', lost);

  return {
    canvas,
    setFlag(image) {
      const texture = new CanvasTexture(image);
      texture.flipY = false;
      texture.minFilter = LinearMipmapLinearFilter;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const aspect = image.width / image.height;
      if (!flag || aspect !== cloth.aspect) {
        if (flag) drop(flag);
        cloth = createCloth(aspect);
        flag = add(cloth, texture, evening);
      } else {
        flag.material.uniforms.uImage!.value = texture;
      }
      picture?.dispose();
      picture = texture;
      update();
    },
    setPole(color) {
      paint.image.data!.set(color);
      paint.needsUpdate = true;
      update();
    },
    setEvening(on) {
      evening.value = on ? 1 : 0;
      update();
    },
    setWind(next) {
      target = next;
      if (!playing) breeze.settle(next);
      update();
    },
    setPlaying(next) {
      playing = next;
      update();
    },
    setReverse(next) {
      goal = next ? 1 : 0;
      update();
    },
    resize(nextWidth, nextHeight) {
      if (nextWidth === 0 || nextHeight === 0) return;
      [width, height] = [nextWidth, nextHeight];
      renderer.setSize(width, height, false);
      // Resizing clears the canvas; do not wait for the next frame.
      draw();
    },
    dispose() {
      cancelAnimationFrame(frame);
      sight.disconnect();
      document.removeEventListener('visibilitychange', update);
      canvas.removeEventListener('webglcontextlost', lost);
      if (flag) drop(flag);
      drop(pole);
      picture?.dispose();
      paint.dispose();
      renderer.dispose();
      // Browsers allow few live contexts; give this one back now rather than at garbage collection.
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
