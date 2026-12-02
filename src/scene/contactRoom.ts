import { CylinderGeometry, Group, Mesh, PointLight, SphereGeometry, Texture, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { fireflies } from './fireflies';
import { contactShadow, opal, plaster } from './materials';
import { block, wall } from './shapes';
import type { shadowTextures } from './textures';

export const ROOM_X = -30;

/**
 * The quiet room through the arch: tall fluted forms on the left, a low platform
 * with an arch-backed chair, and an open arch on the right.
 */
export function contactRoom(noise: Texture, shadows: ReturnType<typeof shadowTextures>) {
  const group = new Group();
  const walls = plaster(0x48568f, noise);
  const pale = plaster(0x7080bb, noise);
  const velvet = plaster(0xc97a4b, noise, { wet: false, grain: 1.4 });
  const brass = plaster(0xd1a35f, noise, { wet: false, grain: 0.4 });
  const metal = plaster(0xcfc6b2, noise, { wet: false, grain: 0 });
  const add = <T extends Mesh>(mesh: T, parent: Group = group) => {
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const rear = wall(
    {
      width: 23,
      base: -1,
      height: 16,
      depth: 1.2,
      openings: [{ x: 15.65, width: 2.6, top: 3.75, arched: true }],
    },
    walls,
  );
  rear.position.set(-42, 0, -4);
  group.add(rear);

  // Steps glimpsed beyond the open arch.
  for (let i = 0; i < 8; i++) {
    group.add(block(-27, -22.6, -1, 0.22 * (i + 1), -14, -5.6 - i * 0.55, pale));
  }

  const flutes = new Group();
  const flute = new CylinderGeometry(0.27, 0.27, 15, 28);
  for (let i = 0; i < 15; i++) {
    const x = -33.35 - i * 0.62;
    const mesh = add(new Mesh(flute, pale), flutes);
    mesh.position.set(x, 6.5, -3.05 + Math.max(0, -34.8 - x) * 0.46);
  }
  group.add(flutes);

  const platform = add(new Mesh(new RoundedBoxGeometry(5.9, 0.56, 3.5, 3, 0.07), pale));
  platform.position.set(-30.35, 0.18, 0.15);
  const TOP = 0.46;

  // The chair: a round seat and a back made of three nested arches.
  const chair = new Group();
  const seat = add(new Mesh(new CylinderGeometry(0.74, 0.68, 0.22, 48), velvet), chair);
  seat.position.y = 0.66;
  const rim = add(new Mesh(new TorusGeometry(0.62, 0.14, 20, 56), velvet), chair);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.76;
  const cushion = add(new Mesh(new SphereGeometry(0.62, 40, 18), velvet), chair);
  cushion.scale.y = 0.2;
  cushion.position.y = 0.76;
  const arches: [number, number][] = [
    [0.78, 0.15],
    [0.48, 0.14],
    [0.19, 0.13],
  ];
  const back = new Group();
  for (const [radius, tube] of arches) {
    const arc = add(new Mesh(new TorusGeometry(radius, tube, 20, 56, Math.PI), velvet), back);
    arc.position.y = 0.34;
    for (const side of [-1, 1]) {
      const foot = add(new Mesh(new CylinderGeometry(tube, tube, 0.34, 20), velvet), back);
      foot.position.set(side * radius, 0.17, 0);
    }
  }
  back.position.set(0, 0.72, -0.56);
  back.rotation.x = -0.14;
  chair.add(back);
  for (const [x, z] of [
    [-0.46, 0.42],
    [0.46, 0.42],
    [-0.46, -0.42],
    [0.46, -0.42],
  ] as const) {
    const leg = add(new Mesh(new CylinderGeometry(0.028, 0.022, 0.58, 12), metal), chair);
    leg.position.set(x * 1.06, 0.29, z * 1.06);
    leg.rotation.set(z * 0.14, 0, -x * 0.14);
  }
  const under = contactShadow(shadows.round, 2.4, 1.9, 0.45);
  under.position.y = 0.006;
  chair.add(under);
  chair.position.set(-28.75, TOP, 0.05);
  chair.rotation.y = -0.42;
  group.add(chair);

  const table = new Group();
  const top = add(new Mesh(new CylinderGeometry(0.55, 0.55, 0.05, 48), brass), table);
  top.position.y = 0.92;
  const stem = add(new Mesh(new CylinderGeometry(0.035, 0.035, 0.9, 12), metal), table);
  stem.position.y = 0.46;
  const foot = add(new Mesh(new CylinderGeometry(0.26, 0.3, 0.05, 36), brass), table);
  foot.position.y = 0.03;
  const pearl = opal();
  const orb = new Mesh(new SphereGeometry(0.19, 40, 24), pearl);
  orb.position.set(0.1, 1.135, 0);
  const tableShade = contactShadow(shadows.round, 1.4, 1.1, 0.35);
  tableShade.position.y = 0.006;
  table.add(orb, tableShade);
  table.position.set(-30.55, TOP, -0.35);
  group.add(table);

  for (const [x, z, sx, sz, turn] of [
    [-32.15, 0.85, 0.66, 0.5, 0.35],
    [-31.45, -0.55, 0.58, 0.45, -0.5],
  ] as const) {
    const pillow = add(new Mesh(new SphereGeometry(1, 40, 22), velvet));
    pillow.scale.set(sx, 0.2, sz);
    pillow.rotation.y = turn;
    pillow.position.set(x, TOP + 0.17, z);
    const shade = contactShadow(shadows.round, sx * 2.7, sz * 2.8, 0.72);
    shade.position.set(x, TOP + 0.006, z);
    group.add(shade);
  }

  const lamp = new PointLight(0xffb36b, 6, 7, 1.7);
  lamp.position.set(-30.2, 2.1, 0.9);
  group.add(lamp);
  const glow = fireflies(20, { x: [-35, -24], y: [0.4, 6], z: [-2, 6] }, { color: 0xffc27a, size: 0.16, seed: 44 });
  group.add(glow.points);

  return {
    group,
    frame(portrait: boolean) {
      flutes.position.x = portrait ? 2.1 : 0;
    },
    animate(time: number) {
      pearl.uniforms.uTime!.value = time;
      glow.animate(time);
    },
  };
}
