import {
  CanvasTexture, CylinderGeometry, DoubleSide, Group, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, PerspectiveCamera,
  PlaneGeometry, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';

/**
 * The only module that imports three.js. WavingView loads it on demand, which keeps the library
 * in a chunk of its own.
 */

/** Everything is in flag heights. The cloth hangs from x = 0 (hoist) to x = aspect (fly). */
const cloth = /* glsl */ `
  uniform float uPhase;
  uniform float uAmplitude;
  uniform float uSag;
  uniform float uAspect;
  varying vec2 vUv;
  varying vec3 vNormal3;

  vec3 cloth(vec2 p) {
    float s = p.x / uAspect;
    // Nothing moves at the pole; the fly end moves most.
    float ramp = s * (1.6 - 0.6 * s);
    // Three waves that run from hoist to fly at different speeds, slightly tilted.
    float z = sin(5.2 * p.x + 0.5 * p.y - uPhase)
      + 0.38 * sin(9.1 * p.x - 1.3 * p.y - 1.55 * uPhase + 1.0)
      + 0.16 * sin(15.0 * p.x + 2.4 * p.y - 2.3 * uPhase + 2.2);
    z *= uAmplitude * ramp;
    // Cloth does not stretch: deep waves and slack both pull the fly end in.
    float x = p.x * (1.0 - 4.0 * uAmplitude * uAmplitude - 0.25 * uSag * s);
    float y = p.y - uSag * s * s * uAspect + 0.12 * z * s;
    return vec3(x, y, z);
  }

  void main() {
    vUv = uv;
    vec3 here = cloth(position.xy);
    const float e = 0.004;
    vec3 across = cloth(position.xy + vec2(e, 0.0)) - here;
    vec3 up = cloth(position.xy + vec2(0.0, e)) - here;
    vNormal3 = normalize(normalMatrix * cross(across, up));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(here, 1.0);
  }
`;

const shading = /* glsl */ `
  uniform sampler2D uFlag;
  uniform vec3 uLight;
  varying vec2 vUv;
  varying vec3 vNormal3;

  void main() {
    // Seen from behind, the same texture coordinates give the mirrored flag, as on real cloth.
    vec3 n = normalize(vNormal3) * (gl_FrontFacing ? 1.0 : -1.0);
    // The light comes from well off to the side, so that even shallow folds show on white cloth.
    float light = dot(n, uLight);
    float shade = clamp(0.28 + 0.88 * light, 0.2, 1.04);
    gl_FragColor = vec4(texture2D(uFlag, vUv).rgb * shade, 1.0);
    #include <colorspace_fragment>
  }
`;

export interface WaveScene {
  readonly canvas: HTMLCanvasElement;
  setFlag(image: HTMLCanvasElement, aspect: number): void;
  /** 1 to 10. */
  setWind(wind: number): void;
  setPlaying(playing: boolean): void;
  setReverse(reverse: boolean): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

const POLE_TOP = 0.62;
const POLE_BOTTOM = -3;
/** The lowest part of the pole in view; the rest runs out of the frame. */
const VIEW_BOTTOM = -0.95;

/** Throws when WebGL is not available. `onLost` runs if the browser takes the context away later. */
export function createWaveScene(onLost: () => void): WaveScene {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;

  const uniforms = {
    uFlag: { value: null as CanvasTexture | null },
    uPhase: { value: 1.2 },
    uAmplitude: { value: 0 },
    uSag: { value: 0 },
    uAspect: { value: 1.5 },
    uLight: { value: new Vector3() },
  };
  const material = new ShaderMaterial({ uniforms, vertexShader: cloth, fragmentShader: shading, side: DoubleSide });
  const flag = new Mesh(new PlaneGeometry(), material);
  // The shader moves the cloth outside the box that culling would use.
  flag.frustumCulled = false;
  flag.visible = false;

  const poleMaterial = new MeshBasicMaterial({ color: '#2B2B2B' });
  const pole = new Mesh(new CylinderGeometry(0.018, 0.018, POLE_TOP - POLE_BOTTOM, 16), poleMaterial);
  pole.position.set(-0.018, (POLE_TOP + POLE_BOTTOM) / 2, 0);
  const finial = new Mesh(new SphereGeometry(0.035, 20, 14), poleMaterial);
  finial.position.set(-0.018, POLE_TOP + 0.02, 0);

  const group = new Group();
  group.add(flag, pole, finial);
  const scene = new Scene();
  scene.add(group);
  const camera = new PerspectiveCamera(28, 1.5, 0.1, 50);

  let aspect = 1.5;
  let targetWind = 5;
  let wind = 5;
  let playing = false;
  let reverse = false;
  let frame = 0;
  let last = 0;

  const applyWind = () => {
    const t = (wind - 1) / 9;
    // Long flags have room for deeper waves; on short ones they would look crumpled.
    uniforms.uAmplitude.value = (0.055 + 0.08 * t) * Math.min(1.15, Math.sqrt(aspect / 1.5));
    uniforms.uSag.value = 0.17 * (1 - t) ** 2;
  };

  const draw = () => {
    group.rotation.y = reverse ? Math.PI + 0.3 : -0.3;
    // From the pole's side of the picture, whichever side that is.
    uniforms.uLight.value.set(reverse ? 0.85 : -0.85, 0.3, 0.55).normalize();
    // Fit pole and cloth, whichever of width and height is tighter.
    const height = POLE_TOP - VIEW_BOTTOM + 0.1;
    const width = aspect + 0.3;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const far = Math.max(height / 2 / half, width / 2 / (half * camera.aspect));
    camera.position.set((reverse ? -1 : 1) * (aspect / 2) * Math.cos(0.3), (POLE_TOP + VIEW_BOTTOM) / 2 + 0.05, far);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    // Ease toward a new wind, and add up the phase, so that moving the slider never makes the cloth jump.
    wind += (targetWind - wind) * Math.min(1, dt * 3);
    uniforms.uPhase.value += dt * (1.3 + 0.75 * wind);
    applyWind();
    draw();
  };

  /** Run while playing in a visible tab; otherwise show one up-to-date still. */
  const update = () => {
    const run = playing && !document.hidden;
    if (run && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run) {
      cancelAnimationFrame(frame);
      frame = 0;
      wind = targetWind;
      applyWind();
      if (!document.hidden) draw();
    }
  };
  const lost = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  document.addEventListener('visibilitychange', update);
  canvas.addEventListener('webglcontextlost', lost);

  return {
    canvas,
    setFlag(image, nextAspect) {
      uniforms.uFlag.value?.dispose();
      const texture = new CanvasTexture(image);
      texture.colorSpace = SRGBColorSpace;
      texture.minFilter = LinearMipmapLinearFilter;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      uniforms.uFlag.value = texture;
      if (nextAspect !== aspect || !flag.visible) {
        aspect = nextAspect;
        uniforms.uAspect.value = aspect;
        flag.geometry.dispose();
        flag.geometry = new PlaneGeometry(aspect, 1, Math.round(80 * aspect), 28).translate(aspect / 2, 0, 0);
        flag.visible = true;
      }
      update();
    },
    setWind(next) {
      targetWind = next;
      update();
    },
    setPlaying(next) {
      playing = next;
      update();
    },
    setReverse(next) {
      reverse = next;
      update();
    },
    resize(width, height) {
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      update();
      // Resizing clears the canvas; do not wait for the next frame.
      if (frame) draw();
    },
    dispose() {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', update);
      canvas.removeEventListener('webglcontextlost', lost);
      uniforms.uFlag.value?.dispose();
      for (const mesh of [flag, pole, finial]) mesh.geometry.dispose();
      material.dispose();
      poleMaterial.dispose();
      renderer.dispose();
      // Browsers allow few live contexts; give this one back now rather than at garbage collection.
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
