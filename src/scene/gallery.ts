import { Group, Mesh, PlaneGeometry, Texture } from 'three';
import { plaster } from './materials';
import { fireflies } from './fireflies';
import { drifting } from './petals';
import { wall } from './shapes';

export const GALLERY_Y = -22;
const BAY = 6.5;

/** The misty arcade below the pool. One project row equals one bay of arches. */
export function gallery(noise: Texture) {
  const group = new Group();
  group.position.y = GALLERY_Y;
  const stone = plaster(0x3c4b8c, noise, { wet: false, grain: 0.7 });
  const vaultStone = plaster(0x2f3c7a, noise, { wet: false, grain: 0.7 });
  // The floor is a little see-through, with a mirrored arcade beneath it.
  const ground = plaster(0x1b2555, noise, { wet: false, grain: 0.8 });
  ground.transparent = true;
  ground.opacity = 0.74;

  const floor = new Mesh(new PlaneGeometry(90, 140), ground);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -40;
  floor.renderOrder = 1;
  group.add(floor);

  const arcade = new Group();
  const module = wall(
    { width: BAY, base: 0, height: 34, depth: 1.5, openings: [{ x: 1.15, width: 4.2, top: 6.4, arched: true }] },
    stone,
  );
  // A broad, deep vaulting arch spans the hall at every bay.
  const rib = wall(
    { width: 24, base: 0, height: 34, depth: 1.9, openings: [{ x: 3.1, width: 17.8, top: 3.4, arched: true }] },
    vaultStone,
  );
  for (let i = -1; i < 12; i++) {
    const vault = new Mesh(rib.geometry, vaultStone);
    vault.position.set(-12, 0, -i * BAY - BAY * 0.5);
    arcade.add(vault);
    for (const side of [-1, 1] as const) {
      const bay = new Mesh(module.geometry, stone);
      bay.rotation.y = (-side * Math.PI) / 2;
      // Each bay's local x runs along the corridor's z axis.
      bay.position.set(side * 10.5, 0, side === 1 ? -i * BAY : -(i + 1) * BAY);
      arcade.add(bay);
    }
  }
  const mirrored = arcade.clone();
  mirrored.scale.y = -1;
  group.add(arcade, mirrored);

  const flecks = drifting(16, { x: [-9, 9], y: [1, 11], z: [-26, 6] }, { size: 0.17, speed: 0.16, colors: [0xbfd0ff, 0x8fa6ff, 0xdfe6ff], seed: 21 });
  group.add(flecks.mesh);

  // Luminous motes rise through the fog.
  const motes = fireflies(46, { x: [-9, 9], y: [0.5, 11], z: [-30, 6] }, { color: 0x9fb8ff, size: 0.08, seed: 31 });
  group.add(motes.points);

  return {
    group,
    scroll(rows: number) {
      arcade.position.z = mirrored.position.z = (((rows * BAY * 0.5) % BAY) + BAY) % BAY;
    },
    /** `above` is how far the camera still is over its resting height. */
    follow(above: number) {
      group.position.y = GALLERY_Y + Math.max(0, above) * 0.86;
    },
    animate(time: number) {
      flecks.animate(time);
      motes.animate(time);
    },
  };
}
