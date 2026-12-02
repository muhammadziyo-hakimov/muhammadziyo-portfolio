/**
 * Original artwork for the portfolio: project covers, detail views and gallery
 * pieces, rendered from the same materials as the site. Run with `npm run art`.
 */
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { renderToStaticMarkup } from 'react-dom/server';
import italic from '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2';
import { motionTests } from '../../src/art/motion';
import { Sketch } from '../../src/art/sketches';
import type { SketchId } from '../../src/content';
import { contactRoom, ROOM_X } from '../../src/scene/contactRoom';
import { courtyard } from '../../src/scene/courtyard';
import { gallery, GALLERY_Y } from '../../src/scene/gallery';
import { contactShadow, opal, plaster, sky, SUN } from '../../src/scene/materials';
import { drifting } from '../../src/scene/petals';
import { block, stone, twistedRing, wall } from '../../src/scene/shapes';
import { noiseTexture, shadowTextures } from '../../src/scene/textures';
import { water } from '../../src/scene/water';

type Shot = {
  width: number;
  height: number;
  eye: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Sky colours from horizon to zenith, or a flat fog colour. */
  sky?: [number, number, number, number];
  fog?: { color: number; near: number; far: number };
  light?: { sky: number; ground: number; hemi: number; sun: number; color: number };
  vignette?: number;
};

type Tools = { noise: Texture; shadows: ReturnType<typeof shadowTextures>; scene: Scene };

function photograph(shot: Shot, build: (tools: Tools) => void): string {
  const canvas = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(shot.width, shot.height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const noise = noiseTexture(512);
  const shadows = shadowTextures();
  const scene = new Scene();

  if (shot.fog) {
    scene.fog = new Fog(shot.fog.color, shot.fog.near, shot.fog.far);
    scene.background = new Color(shot.fog.color);
  } else {
    const heaven = sky(noise);
    const uniforms = (heaven.material as ShaderMaterial).uniforms;
    if (shot.sky) ['uHorizon', 'uLow', 'uHigh', 'uCloud'].forEach((name, i) => uniforms[name]!.value.set(shot.sky![i]));
    if (shot.sky) uniforms.uNight!.value = 0;
    scene.add(heaven);
  }

  const light = shot.light ?? { sky: 0x3a4a8e, ground: 0x070a1c, hemi: 1.5, sun: 2.7, color: 0xd4deff };
  const sun = new DirectionalLight(light.color, light.sun);
  sun.position.copy(SUN).multiplyScalar(50);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(4096);
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 5, far: 110 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(new HemisphereLight(light.sky, light.ground, light.hemi), sun);

  build({ noise, shadows, scene });

  const camera = new PerspectiveCamera(shot.fov, shot.width / shot.height, 0.1, 500);
  camera.position.set(...shot.eye);
  camera.lookAt(new Vector3(...shot.look));
  renderer.render(scene, camera);
  renderer.render(scene, camera);

  const out = finish(canvas, shot.width, shot.height, shot.vignette ?? 0.24);
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}

/** A touch of vignette and grain, then WebP. */
function finish(source: HTMLCanvasElement, width: number, height: number, vignette: number): string {
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const c = out.getContext('2d')!;
  c.drawImage(source, 0, 0, width, height);
  const g = c.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.3, width / 2, height / 2, Math.hypot(width, height) * 0.58);
  g.addColorStop(0, 'rgba(2, 5, 18, 0)');
  g.addColorStop(1, `rgba(2, 5, 18, ${vignette})`);
  c.fillStyle = g;
  c.fillRect(0, 0, width, height);
  const data = c.getImageData(0, 0, width, height);
  let seed = 7;
  for (let i = 0; i < data.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const grain = (seed / 2147483647 - 0.5) * 9;
    data.data[i]! += grain;
    data.data[i + 1]! += grain;
    data.data[i + 2]! += grain;
  }
  c.putImageData(data, 0, 0);
  return out.toDataURL('image/webp', 0.84);
}

const solid = <T extends Mesh>(mesh: T, x: number, y: number, z: number, scene: Scene | Group) => {
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
};

function pool(scene: Scene, noise: Texture, tint: number, bed: number, width: number, height: number) {
  const surface = water(noise, width, height);
  const uniforms = (surface.mesh.material as ShaderMaterial).uniforms;
  uniforms.color!.value.set(tint);
  uniforms.uBed!.value.set(bed);
  surface.mesh.position.set(0, 0, 0);
  surface.animate(6);
  scene.add(surface.mesh);
  return surface;
}

/* ---------- Tideline: a queue in a cool channel ---------- */

const tidelineSky: [number, number, number, number] = [0xe9f4ef, 0xc2e2e4, 0x6fa9bd, 0xf5fbf8];
const tidelineLight = { sky: 0xd6f0f4, ground: 0x6f9a9c, hemi: 2.1, sun: 2.5, color: 0xfff2dd };

function channel({ noise, shadows, scene }: Tools, width: number, height: number) {
  const walls = plaster(0xb7d3d1, noise);
  const pale = plaster(0xe3eee9, noise);
  const coral = plaster(0xe8927c, noise, { wet: false, grain: 0.5 });
  pool(scene, noise, 0x4f93a1, 0x2d6475, width, height);
  scene.add(block(-9, -3.1, -1, 1.5, -26, 14, pale));
  scene.add(block(3.1, 9, -1, 1.5, -26, 14, pale));
  const gate = wall({ width: 6.4, base: -1, height: 7.8, depth: 1.1, openings: [{ x: 1.85, width: 2.7, top: 2.2, arched: true }] }, walls);
  gate.position.set(-3.2, 0, -5);
  scene.add(gate);
  for (let i = 0; i < 3; i++) {
    const tower = wall({ width: 3.2, base: 0, height: 5.5 + i * 1.6, depth: 1, openings: [{ x: 1.05, width: 1.1, y: 1.7, top: 3.6, arched: true }] }, walls);
    tower.position.set(i === 1 ? 4.6 : -8.2 + i * 0.4, 1.4, -7 - i * 3.5);
    scene.add(tower);
  }
  const pearl = opal();
  const ball = new SphereGeometry(0.62, 64, 40);
  const spots: [number, number, boolean][] = [
    [0.05, -5.4, false],
    [0, -2.9, false],
    [0.12, -1.2, false],
    [-0.08, 0.5, true],
    [0.1, 2.2, false],
    [-0.05, 3.9, false],
    [0.06, 5.6, true],
  ];
  for (const [x, z, warm] of spots) {
    const sphere = solid(new Mesh(ball, warm ? coral : pearl), x, 0.5, z, scene);
    sphere.receiveShadow = false;
    const shade = contactShadow(shadows.round, 1.9, 1.5, 0.45);
    shade.position.set(x - 0.15, 0.012, z);
    scene.add(shade);
  }
}

/* ---------- Cadence: stations that build one assembly ---------- */

const cadenceSky: [number, number, number, number] = [0xfbeccc, 0xf6d795, 0xe6a95a, 0xfdf3da];
const cadenceLight = { sky: 0xfff2d8, ground: 0xb77f4e, hemi: 2.0, sun: 2.5, color: 0xfff1d6 };

function stations({ noise, shadows, scene }: Tools) {
  const floor = plaster(0xe9bd75, noise, { wet: false });
  const wallMat = plaster(0xf2cf8e, noise, { wet: false });
  const cream = plaster(0xfbefd9, noise, { wet: false });
  const indigo = plaster(0x41477a, noise, { wet: false, grain: 0.6 });
  const brick = plaster(0xb8503c, noise, { wet: false, grain: 0.6 });
  scene.add(block(-30, 30, -1, 0, -20, 20, floor));
  const back = wall(
    {
      width: 40,
      base: 0,
      height: 16,
      depth: 1.4,
      openings: [
        { x: 9, width: 3.4, top: 4.6, arched: true },
        { x: 18.3, width: 3.4, top: 4.6, arched: true },
        { x: 27.6, width: 3.4, top: 4.6, arched: true },
      ],
    },
    wallMat,
  );
  back.position.set(-20, 0, -6);
  scene.add(back);

  // A low belt links the stations.
  scene.add(block(-11, 11, 0, 0.18, 1.55, 2.5, indigo));
  for (let i = 0; i < 14; i++) {
    solid(new Mesh(new RoundedBoxGeometry(0.46, 0.34, 0.46, 3, 0.07), i % 3 ? cream : brick), -9.4 + i * 1.45, 0.36, 2.02, scene);
  }

  const pearl = opal();
  for (let i = 0; i < 5; i++) {
    const x = -5.6 + i * 2.8;
    const h = 0.7 + i * 0.38;
    solid(new Mesh(new RoundedBoxGeometry(1.85, h, 1.85, 3, 0.06), cream), x, h / 2, -0.4, scene);
    const shade = contactShadow(shadows.round, 3.6, 3.2, 0.4);
    shade.position.set(x - 0.25, 0.01, -0.4);
    scene.add(shade);
    let y = h;
    solid(new Mesh(new RoundedBoxGeometry(0.95, 0.5, 0.95, 4, 0.08), indigo), x, y + 0.25, -0.4, scene);
    y += 0.5;
    if (i > 0) {
      solid(new Mesh(new CylinderGeometry(0.3, 0.3, 0.46, 40), brick), x, y + 0.23, -0.4, scene);
      y += 0.46;
    }
    if (i > 1) {
      const ring = solid(new Mesh(new TorusGeometry(0.36, 0.1, 24, 56), cream), x, y + 0.09, -0.4, scene);
      ring.rotation.x = Math.PI / 2;
      y += 0.18;
    }
    if (i > 2) {
      solid(new Mesh(new CylinderGeometry(0.05, 0.05, 0.5, 16), indigo), x, y + 0.2, -0.4, scene);
      y += 0.45;
    }
    if (i > 3) solid(new Mesh(new SphereGeometry(0.34, 56, 32), pearl), x, y + 0.3, -0.4, scene);
  }
}

/* ---------- Frontdoor: an open door at dusk ---------- */

const doorSky: [number, number, number, number] = [0xb06a86, 0x5b4382, 0x1f1c46, 0x8d5f92];
const doorLight = { sky: 0x8884d2, ground: 0x2c2148, hemi: 1.7, sun: 1.1, color: 0xc9b6ff };

function doorway({ noise, shadows, scene }: Tools, width: number, height: number, card: boolean) {
  const night = plaster(0x5b4d8a, noise);
  const stepMat = plaster(0x8c76ab, noise);
  const terracotta = plaster(0xc4614f, noise, { wet: false });
  const paper = plaster(0xfff6ea, noise, { wet: false, grain: 0.3 });
  const cardStock = new MeshBasicMaterial({ color: 0xf4e7df });
  pool(scene, noise, 0x2d2754, 0x181434, width, height);
  const front = wall({ width: 30, base: -1, height: 17, depth: 1.2, openings: [{ x: 13.4, width: 3.2, top: 5.1, arched: true }] }, night);
  front.position.set(-15, 0, -3);
  scene.add(front);
  // The warm room beyond.
  const glow = new Mesh(new BoxGeometry(7, 9, 0.2), new MeshBasicMaterial({ color: 0xffc78a }));
  glow.position.set(0, 3.5, -6.4);
  scene.add(glow);
  const inner = plaster(0xf2a977, noise, { wet: false });
  for (let i = 0; i < 4; i++) scene.add(block(-2.4, 2.4, 0, 1.2 + i * 0.28, -6.2, -4.2 - i * 0.5, inner));
  for (let i = 0; i < 4; i++) {
    const half = 2.5 - i * 0.2;
    scene.add(block(-half, half, -1, 0.24 * (i + 1), -3.1, -0.9 - i * 0.55, stepMat));
  }
  const spill = new PointLight(0xffb36b, 70, 22, 1.8);
  spill.position.set(0, 3.4, -2.4);
  scene.add(spill);
  const inside = new PointLight(0xffd29a, 40, 12, 1.6);
  inside.position.set(0.5, 4, -5);
  scene.add(inside);
  const leaf = new Group();
  const panel = solid(new Mesh(new RoundedBoxGeometry(1.55, 5.3, 0.16, 3, 0.05), terracotta), 0.77, 2.65, 0, leaf);
  panel.receiveShadow = false;
  solid(new Mesh(new SphereGeometry(0.1, 24, 16), paper), 1.35, 2.5, 0.16, leaf);
  leaf.position.set(-1.6, 0.96, -2.95);
  leaf.rotation.y = -1.02;
  scene.add(leaf);
  const pearl = opal();
  solid(new Mesh(new SphereGeometry(0.42, 56, 32), pearl), 3.7, 0.4, 1.2, scene);
  const moon = new Mesh(new TorusGeometry(0.55, 0.07, 20, 64), new MeshBasicMaterial({ color: 0xffe9cf }));
  moon.position.set(-4.6, 5.6, -2.8);
  scene.add(moon);

  if (card) {
    const ticket = new Group();
    solid(new Mesh(new RoundedBoxGeometry(2.5, 1.55, 0.1, 4, 0.05), cardStock), 0, 0, 0, ticket);
    const ink = new MeshBasicMaterial({ color: 0x3a3160 });
    const warm = new MeshBasicMaterial({ color: 0xd36b52 });
    for (const [x, y, w, mat] of [
      [-0.45, 0.4, 1.2, ink],
      [-0.62, 0.08, 0.86, ink],
      [-0.52, -0.16, 1.06, ink],
      [0.7, -0.45, 0.62, warm],
    ] as const) {
      const bar = new Mesh(new RoundedBoxGeometry(w, 0.11, 0.03, 2, 0.015), mat);
      bar.position.set(x, y, 0.07);
      ticket.add(bar);
    }
    ticket.position.set(1.15, 2.35, 0.6);
    ticket.rotation.set(-0.06, -0.34, 0.07);
    scene.add(ticket);
    const shade = contactShadow(shadows.round, 2.6, 1.2, 0.4);
    shade.position.set(1.15, 0.99, -0.5);
    scene.add(shade);
  }
}

/* ---------- Shots of the site's own rooms ---------- */

function home({ noise, shadows, scene }: Tools, width: number, height: number) {
  const room = courtyard(noise, shadows);
  room.animate(3);
  scene.add(room.group, drifting(46, { x: [-7, 8], y: [0.05, 8], z: [-1.5, 8] }).mesh);
  const surface = water(noise, width, height);
  surface.animate(5);
  scene.add(surface.mesh);
}

/* ---------- Sketches and motion frames ---------- */

async function drawing(id: SketchId, width: number, height: number): Promise<string> {
  const markup = renderToStaticMarkup(<Sketch id={id} instance="art" />)
    .replace(/width="\d+" height="\d+"/, `width="${width}" height="${height}"`)
    .replace(
      '<defs>',
      `<style>@font-face{font-family:'Instrument Serif';font-style:italic;src:url(${italic}) format('woff2')}</style><defs>`,
    );
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await image.decode();
  // Embedded fonts finish loading a moment after the image decodes.
  await new Promise((resolve) => setTimeout(resolve, 250));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/webp', 0.9);
}

function frame(id: keyof typeof motionTests, width: number, height: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  motionTests[id](canvas.getContext('2d')!, width, height, 2.2);
  return canvas.toDataURL('image/webp', 0.88);
}

const jobs: Record<string, () => string | Promise<string>> = {
  'tideline-cover': () =>
    photograph({ width: 1600, height: 1000, eye: [7.4, 5.4, 10.6], look: [-0.4, 1, -1.6], fov: 39, sky: tidelineSky, light: tidelineLight }, (t) =>
      channel(t, 1200, 750),
    ),
  'tideline-detail': () =>
    photograph({ width: 1600, height: 900, eye: [2.3, 2.1, 2.9], look: [-0.15, 1.45, -4.4], fov: 40, sky: tidelineSky, light: tidelineLight }, (t) =>
      channel(t, 1200, 675),
    ),
  'cadence-cover': () =>
    photograph({ width: 1600, height: 1000, eye: [6.8, 6.4, 13.2], look: [0.1, 1.2, -0.4], fov: 35, sky: cadenceSky, light: cadenceLight }, stations),
  'cadence-detail': () =>
    photograph({ width: 1600, height: 900, eye: [5.4, 3.9, 6.6], look: [1.5, 1.65, -0.3], fov: 36, sky: cadenceSky, light: cadenceLight }, stations),
  'frontdoor-cover': () =>
    photograph(
      { width: 1600, height: 1000, eye: [3.4, 2.7, 11.4], look: [-0.4, 2.55, -3], fov: 37, sky: doorSky, light: doorLight, vignette: 0.35 },
      (t) => doorway(t, 1200, 750, false),
    ),
  'frontdoor-detail': () =>
    photograph(
      { width: 1600, height: 900, eye: [-0.7, 2.7, 6.5], look: [0.5, 2.35, -1.6], fov: 40, sky: doorSky, light: doorLight, vignette: 0.35 },
      (t) => doorway(t, 1200, 675, true),
    ),
  'xp-courtyard': () =>
    photograph({ width: 900, height: 1000, eye: [-3.6, 2.7, 12.4], look: [1.9, 2.5, -2], fov: 40 }, (t) => home(t, 900, 1000)),
  'xp-arch': () =>
    photograph({ width: 900, height: 1000, eye: [ROOM_X + 3.4, 3.2, 8.6], look: [ROOM_X + 0.8, 1.75, -1], fov: 40 }, ({ noise, shadows, scene }) => {
      scene.add(contactRoom(noise, shadows).group);
      const surface = water(noise, 900, 1000);
      surface.animate(8);
      scene.add(surface.mesh);
    }),
  'xp-arcade': () =>
    photograph(
      {
        width: 900,
        height: 1000,
        eye: [-5.2, GALLERY_Y + 2.6, 9],
        look: [2.4, GALLERY_Y + 5.2, -6],
        fov: 58,
        fog: { color: 0x0c1431, near: 10, far: 50 },
        light: { sky: 0x5b6fc4, ground: 0x0d1230, hemi: 1.7, sun: 1.3, color: 0xc9d7ff },
      },
      ({ noise, scene }) => scene.add(gallery(noise).group),
    ),
  'xp-ring': () =>
    photograph({ width: 1000, height: 1000, eye: [0, 2.5, 6.2], look: [0, 1.55, 0], fov: 34 }, ({ noise, shadows, scene }) => {
      const pale = plaster(0x7282bd, noise);
      solid(new Mesh(new CylinderGeometry(1.05, 1.12, 0.4, 64), pale), 0, 0.2, 0, scene);
      const ring = solid(new Mesh(twistedRing(), opal()), 0, 1.75, 0, scene);
      ring.rotation.y = -0.62;
      const shade = contactShadow(shadows.round, 1.8, 1.3, 0.55);
      shade.position.y = 0.41;
      scene.add(shade);
      const surface = water(noise, 1000, 1000);
      surface.animate(3);
      scene.add(surface.mesh);
      const rock = plaster(0x6676ad, noise, { grain: 1.5 });
      const boulder = stone(0.55, 5, rock);
      boulder.position.set(-2.1, 0.1, -1.2);
      scene.add(boulder);
    }),
  'xp-gate': () =>
    photograph({ width: 1200, height: 800, eye: [-4.6, 4.4, 4.8], look: [0.4, 1.4, -4.2], fov: 42, sky: tidelineSky, light: tidelineLight }, (t) =>
      channel(t, 1200, 800),
    ),
  'xp-queue-sketch': () => drawing('queue', 1200, 900),
  'xp-process-chart': () => drawing('process-chart', 900, 1200),
  'xp-balance-sketch': () => drawing('balance', 1200, 900),
  'xp-state-sketch': () => drawing('state-machine', 1200, 900),
  'xp-ripples': () => frame('ripples', 1200, 900),
  'xp-conveyor': () => frame('conveyor', 1200, 800),
  'xp-orbit': () => frame('orbit', 1000, 1000),
};

declare global {
  interface Window {
    art: { names: string[]; render: (name: string) => Promise<string> };
  }
}
window.art = { names: Object.keys(jobs), render: async (name) => jobs[name]!() };
