import { BoxGeometry, BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, Material, Mesh, Path, Shape, Vector3 } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from './textures';

export type Opening = {
  x: number;
  width: number;
  /** Bottom of the opening. Omit for a doorway that reaches the floor. */
  y?: number;
  /** Top of the straight sides. */
  top: number;
  arched?: boolean;
};

const shadowed = <T extends Mesh>(mesh: T) => {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

/**
 * A thick wall facing +z with its left edge at x = 0. Openings keep the full wall
 * depth, so their sides catch light and read as deep.
 */
export function wall(
  { width, base, height, depth, openings }: { width: number; base: number; height: number; depth: number; openings: Opening[] },
  material: Material,
) {
  const shape = new Shape();
  shape.moveTo(0, base);
  const doors = openings.filter((o) => o.y === undefined).sort((a, b) => a.x - b.x);
  for (const door of doors) {
    shape.lineTo(door.x, base);
    shape.lineTo(door.x, door.top);
    if (door.arched) shape.absarc(door.x + door.width / 2, door.top, door.width / 2, Math.PI, 0, true);
    else shape.lineTo(door.x + door.width, door.top);
    shape.lineTo(door.x + door.width, base);
  }
  shape.lineTo(width, base);
  shape.lineTo(width, height);
  shape.lineTo(0, height);
  shape.closePath();

  for (const window of openings) {
    if (window.y === undefined) continue;
    const hole = new Path();
    hole.moveTo(window.x, window.y);
    hole.lineTo(window.x + window.width, window.y);
    hole.lineTo(window.x + window.width, window.top);
    if (window.arched) hole.absarc(window.x + window.width / 2, window.top, window.width / 2, 0, Math.PI, false);
    else hole.lineTo(window.x, window.top);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 });
  geometry.translate(0, 0, -depth);
  return shadowed(new Mesh(geometry, material));
}

/** A box described by its extents. */
export function block(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, material: Material) {
  const mesh = new Mesh(new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), material);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return shadowed(mesh);
}

/**
 * A closed belt with a single half twist (a Moebius loop with some thickness),
 * standing in the x-y plane.
 */
export function twistedRing(radius = 1.05, wide = 0.5, thick = 0.2, around = 220, across = 48): BufferGeometry {
  const point = (u: number, v: number, out: Vector3) => {
    const twist = u / 2 + 0.6;
    const p = wide * Math.cos(v);
    const q = thick * Math.sin(v);
    const radial = radius + p * Math.cos(twist) - q * Math.sin(twist);
    const axial = p * Math.sin(twist) + q * Math.cos(twist);
    return out.set(Math.cos(u) * radial, Math.sin(u) * radial, axial);
  };
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const here = new Vector3();
  const du = new Vector3();
  const dv = new Vector3();
  const e = 1e-4;
  for (let i = 0; i <= around; i++) {
    const u = (i / around) * Math.PI * 2;
    for (let j = 0; j <= across; j++) {
      const v = (j / across) * Math.PI * 2;
      point(u, v, here);
      positions.push(here.x, here.y, here.z);
      point(u + e, v, du).sub(here);
      point(u, v + e, dv).sub(here);
      const normal = du.cross(dv).normalize();
      normals.push(normal.x, normal.y, normal.z);
    }
  }
  const row = across + 1;
  for (let i = 0; i < around; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * row + j;
      const b = a + row;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

/** Layered waves along random directions: cheap, smooth and repeatable noise. */
function lumps(seed: number, layers: number, roughness: number) {
  const random = seeded(seed);
  const waves = Array.from({ length: layers }, (_, i) => ({
    axis: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
    frequency: (1.8 + random() * 1.6) * (1 + i * 0.55),
    size: roughness / (1 + i * 0.75),
    phase: random() * Math.PI * 2,
  }));
  return (direction: Vector3) =>
    waves.reduce((sum, w) => sum + w.size * Math.sin(direction.dot(w.axis) * w.frequency + w.phase), 1);
}

/** A unit sphere pushed out of true, with normals that follow the new surface. */
function weathered(detail: number, shape: (direction: Vector3) => number) {
  const raw = new IcosahedronGeometry(1, detail);
  raw.deleteAttribute('normal');
  raw.deleteAttribute('uv');
  const geometry = mergeVertices(raw);
  raw.dispose();
  const position = geometry.attributes.position!;
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();
    v.multiplyScalar(shape(v));
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A weathered river stone with a few flattened faces. */
export function stone(radius: number, seed: number, material: Material) {
  const broad = lumps(seed, 6, 0.085);
  const random = seeded(seed + 100);
  const cuts = Array.from({ length: 5 }, () => ({
    axis: new Vector3(random() - 0.5, random() * 0.8 - 0.2, random() - 0.5).normalize(),
    depth: 0.82 + random() * 0.14,
  }));
  const geometry = weathered(24, (d) => {
    let r = broad(d);
    for (const cut of cuts) {
      const along = d.dot(cut.axis) * r;
      if (along > cut.depth) r -= (along - cut.depth) * 0.75;
    }
    return r;
  });
  geometry.scale(radius, radius, radius);
  return shadowed(new Mesh(geometry, material));
}

/** An eroded ridge of unit size, to be stretched into the landscape. */
export function ridge(seed: number) {
  return weathered(32, lumps(seed, 11, 0.13));
}
