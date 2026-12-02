import { DoubleSide, InstancedMesh, MeshBasicMaterial, Object3D, Shape, ShapeGeometry, Color } from 'three';
import { seeded } from './textures';

type Area = { x: [number, number]; y: [number, number]; z: [number, number] };

/** Sparse petals (or pale flecks in the gallery) that fall, sway and begin again. */
export function drifting(count: number, area: Area, { size = 0.1, speed = 0.22, colors = [0xa9b7ee, 0xc6d0fb, 0xf0d0b0], seed = 3 } = {}) {
  const outline = new Shape();
  outline.moveTo(0, -size * 0.55);
  outline.bezierCurveTo(size * 0.75, -size * 0.35, size * 0.62, size * 0.5, size * 0.12, size * 0.52);
  outline.quadraticCurveTo(0, size * 0.34, -size * 0.12, size * 0.52);
  outline.bezierCurveTo(-size * 0.62, size * 0.5, -size * 0.75, -size * 0.35, 0, -size * 0.55);
  const geometry = new ShapeGeometry(outline, 6);
  const position = geometry.attributes.position!;
  // Cup each petal a little so it catches the eye as it turns.
  for (let i = 0; i < position.count; i++) position.setZ(i, (position.getX(i) ** 2 / size) * 0.55);

  const mesh = new InstancedMesh(geometry, new MeshBasicMaterial({ side: DoubleSide }), count);
  mesh.frustumCulled = false;
  const random = seeded(seed);
  const span = (range: [number, number]) => range[0] + random() * (range[1] - range[0]);
  const items = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, new Color(colors[i % colors.length]));
    return {
      x: span(area.x),
      y: span(area.y),
      z: span(area.z),
      fall: speed * (0.6 + random() * 0.9),
      phase: random() * Math.PI * 2,
      spin: 0.4 + random() * 1.2,
      scale: 0.65 + random() * 0.7,
    };
  });
  const dummy = new Object3D();
  const height = area.y[1] - area.y[0];

  const animate = (time: number) => {
    items.forEach((item, i) => {
      const y = area.y[0] + ((((item.y - area.y[0] - time * item.fall) % height) + height) % height);
      dummy.position.set(item.x + Math.sin(time * 0.35 + item.phase) * 0.5, y, item.z + Math.cos(time * 0.27 + item.phase) * 0.25);
      dummy.rotation.set(time * item.spin * 0.7 + item.phase, time * item.spin * 0.45, item.phase + Math.sin(time * 0.6 + item.phase));
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  animate(0);
  return { mesh, animate };
}
