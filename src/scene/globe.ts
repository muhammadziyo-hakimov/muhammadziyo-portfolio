import { BufferGeometry, Color, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, PerspectiveCamera, Points, PointsMaterial, Scene } from 'three';
import { seeded } from './textures';

/** The near-black room: a large, faint wireframe globe. */
export function globeRoom() {
  const scene = new Scene();
  scene.background = new Color(0x060914);
  const camera = new PerspectiveCamera(40, 1, 0.1, 200);
  camera.position.z = 17;

  const RADIUS = 6.4;
  const SEGMENTS = 96;
  const lines: number[] = [];
  const at = (lat: number, lon: number) => [
    RADIUS * Math.cos(lat) * Math.cos(lon),
    RADIUS * Math.sin(lat),
    RADIUS * Math.cos(lat) * Math.sin(lon),
  ];
  for (let i = 1; i < 16; i++) {
    const lat = -Math.PI / 2 + (i / 16) * Math.PI;
    for (let j = 0; j < SEGMENTS; j++) {
      lines.push(...at(lat, (j / SEGMENTS) * Math.PI * 2), ...at(lat, ((j + 1) / SEGMENTS) * Math.PI * 2));
    }
  }
  for (let i = 0; i < 28; i++) {
    const lon = (i / 28) * Math.PI * 2;
    for (let j = 0; j < SEGMENTS / 2; j++) {
      const a = -Math.PI / 2 + (j / (SEGMENTS / 2)) * Math.PI;
      const b = -Math.PI / 2 + ((j + 1) / (SEGMENTS / 2)) * Math.PI;
      lines.push(...at(a, lon), ...at(b, lon));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(lines, 3));
  const globe = new LineSegments(geometry, new LineBasicMaterial({ color: 0xa7b8ff, transparent: true, opacity: 0.15, depthWrite: false }));
  const tilt = new Group();
  tilt.add(globe);
  tilt.rotation.z = 0.16;
  scene.add(tilt);

  const random = seeded(8);
  const stars: number[] = [];
  for (let i = 0; i < 260; i++) stars.push((random() - 0.5) * 70, (random() - 0.5) * 46, -8 - random() * 30);
  const dust = new BufferGeometry();
  dust.setAttribute('position', new Float32BufferAttribute(stars, 3));
  scene.add(new Points(dust, new PointsMaterial({ color: 0x9fb0e8, size: 0.08, transparent: true, opacity: 0.55 })));

  return {
    scene,
    camera,
    resize(aspect: number) {
      camera.aspect = aspect;
      // Keep the globe large but whole on narrow screens.
      camera.position.z = aspect < 0.9 ? 17 + (0.9 - aspect) * 22 : 17;
      camera.updateProjectionMatrix();
    },
    animate(time: number, panX: number, panY: number) {
      globe.rotation.y = time * 0.035 + panX * 0.0011;
      tilt.rotation.x = 0.12 + Math.sin(panY * 0.0011) * 0.5;
    },
  };
}
