import { CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, BufferGeometry, Float32BufferAttribute, PointLight, Texture } from 'three';
import { fireflies } from './fireflies';
import { contactShadow, opal, plaster, SUN } from './materials';
import { block, ridge, stone, twistedRing, wall } from './shapes';
import type { shadowTextures } from './textures';

/** The left wall: from near the camera back to the rear wall, pierced by the arch. */
const LEFT = { from: [-10.8, 2.9], to: [-3.1, -3.5] } as const;
const LEFT_LENGTH = Math.hypot(LEFT.to[0] - LEFT.from[0], LEFT.to[1] - LEFT.from[1]);
const LEFT_YAW = Math.atan2(LEFT.from[1] - LEFT.to[1], LEFT.to[0] - LEFT.from[0]);

/**
 * The home scene: pale steps rising from a shallow pool to an opal ring,
 * an arch on the left and deep openings onto a lavender sky.
 */
export function courtyard(noise: Texture, shadows: ReturnType<typeof shadowTextures>) {
  const group = new Group();
  const walls = plaster(0x4a5893, noise);
  const pale = plaster(0x7282bd, noise);

  // Rear wall, built twice: portrait screens need the openings closer to centre.
  const rear = (openings: { x: number; width: number; y: number; top: number }[]) => {
    const mesh = wall(
      { width: 20.6, base: -1, height: 17, depth: 1.3, openings: openings.map((o) => ({ ...o, x: o.x + 3.6 })) },
      walls,
    );
    mesh.position.set(-3.6, 0, -4);
    group.add(mesh);
    return mesh;
  };
  const rearWide = rear([
    { x: 5.0, width: 1.3, y: 1.75, top: 5.55 },
    { x: 7.7, width: 2.7, y: 3.9, top: 11 },
    { x: -2.5, width: 1.1, y: 7.7, top: 11 },
  ]);
  const rearTall = rear([
    { x: 2.55, width: 1.25, y: 1.75, top: 5.7 },
    { x: 5.8, width: 2.4, y: 3.9, top: 12 },
  ]);
  rearTall.visible = false;

  const left = wall(
    {
      width: LEFT_LENGTH,
      base: -1,
      height: 17,
      depth: 1.15,
      openings: [
        { x: 2.0, width: 1.9, top: 3.5, arched: true },
        { x: 5.5, width: 2.75, top: 4.2, arched: true },
      ],
    },
    walls,
  );
  left.position.set(LEFT.from[0], 0, LEFT.from[1]);
  left.rotation.y = LEFT_YAW;
  group.add(left);

  // The landing that carries the sculpture.
  group.add(block(-1.5, 17, -1, 1.75, -4.1, -1.75, pale));
  group.add(block(-1.56, 17, 1.66, 1.752, -4.1, -1.68, pale));

  // Seven steps rising out of the water.
  const STEPS = 7;
  for (let i = 0; i < STEPS; i++) {
    const top = (i + 1) * 0.25;
    const front = -1.11 + (STEPS - 1 - i) * 0.64;
    const half = (4.9 - (i / (STEPS - 1)) * 1.35) / 2;
    group.add(block(0.35 - half, 0.35 + half, -1, top - 0.07, -1.75, front, pale));
    group.add(block(0.35 - half - 0.04, 0.35 + half + 0.04, top - 0.07, top, -1.75, front + 0.07, pale));
    if (i < STEPS - 1) {
      // Soft shade gathers in the corner under the next riser.
      const shade = contactShadow(shadows.edge, half * 2 - 0.12, 0.34, 0.3);
      shade.position.set(0.35, top + 0.004, front - 0.64 + 0.07 + 0.17);
      group.add(shade);
    }
  }

  const wallShade = contactShadow(shadows.edge, 17, 0.8, 0.34);
  wallShade.position.set(7, 1.757, -3.6);
  group.add(wallShade);

  // The sculpture: a plinth and a ring with one half twist.
  const sculpture = new Group();
  const plinth = new Mesh(new CylinderGeometry(0.9, 0.96, 0.34, 56), pale);
  plinth.position.y = 1.92;
  plinth.castShadow = plinth.receiveShadow = true;
  const pearl = opal();
  const ring = new Mesh(twistedRing(), pearl);
  ring.position.y = 3.47;
  ring.castShadow = true;
  const underPlinth = contactShadow(shadows.round, 3, 2.4, 0.5);
  underPlinth.position.y = 1.76;
  const underRing = contactShadow(shadows.round, 1.5, 1.1, 0.55);
  underRing.position.y = 2.095;
  sculpture.add(plinth, ring, underPlinth, underRing);
  sculpture.position.set(4.5, 0, -2.75);
  group.add(sculpture);

  const rock = plaster(0x6676ad, noise, { grain: 1.6 });
  const boulder = stone(0.82, 4, rock);
  boulder.scale.set(1.15, 0.78, 0.95);
  boulder.position.set(5.5, 0.22, 1.7);
  const pebble = stone(0.5, 9, rock);
  pebble.scale.set(1.2, 0.62, 1);
  pebble.position.set(4.75, 0.02, 4.7);
  group.add(boulder, pebble);
  // Each stone darkens the water where it breaks the surface.
  for (const [x, z, w, d] of [
    [5.42, 1.85, 3.1, 2.4],
    [4.68, 4.85, 1.9, 1.5],
  ] as const) {
    const wet = contactShadow(shadows.round, w, d, 0.5);
    wet.position.set(x, 0.012, z);
    group.add(wet);
  }

  // Low weathered ridges seen through the arch, paling with distance.
  for (const [x, z, sx, sy, sz, seed, tone] of [
    [-26, -44, 17, 5.6, 9, 3, 0x232c63],
    [-6, -62, 22, 6.2, 10, 8, 0x2f3a78],
    [-52, -34, 16, 7.4, 10, 12, 0x1d255a],
    [18, -56, 20, 6, 10, 17, 0x29336e],
    [-30, -78, 40, 8.5, 12, 23, 0x3b4789],
  ] as const) {
    const mesh = new Mesh(ridge(seed), plaster(tone, noise, { wet: false, grain: 1.2 }));
    mesh.position.set(x, -0.6, z);
    mesh.scale.set(sx, sy, sz);
    group.add(mesh);
  }

  // An unseen slab above the frame throws one long diagonal shadow on the plaster.
  const slab = new BufferGeometry();
  const lift = (x: number, y: number): [number, number, number] => [x + (SUN.x / SUN.z) * 6, y + (SUN.y / SUN.z) * 6, 2];
  slab.setAttribute('position', new Float32BufferAttribute([...lift(-3.8, 2.6), ...lift(0.4, 12), ...lift(-3.8, 12)], 3));
  slab.computeVertexNormals();
  const blocker = new Mesh(slab, new MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: DoubleSide }));
  blocker.castShadow = true;
  group.add(blocker);

  // Lamplight pools at the foot of the sculpture; fireflies drift across the pool.
  const lamp = new PointLight(0xffb36b, 7, 7, 1.7);
  lamp.position.set(0, 2.7, 1.2);
  sculpture.add(lamp);
  const glow = fireflies(30, { x: [-7, 9], y: [0.3, 6.5], z: [-3, 8] }, { color: 0xffc27a, size: 0.17, seed: 5 });
  group.add(glow.points);

  return {
    group,
    pearl,
    ring,
    frame(portrait: boolean) {
      if (rearTall.visible === portrait) return false;
      rearTall.visible = portrait;
      rearWide.visible = !portrait;
      sculpture.position.x = portrait ? 2.15 : 4.5;
      return true;
    },
    animate(time: number) {
      pearl.uniforms.uTime!.value = time;
      ring.rotation.y = -0.42 + Math.sin(time * 0.16) * 0.34;
      glow.animate(time);
    },
  };
}
