import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Points, ShaderMaterial } from 'three';
import { seeded } from './textures';

/** Shared by every swarm: half the drawing-buffer height, so the glow keeps its size on any screen. */
export const glowScale = { value: 420 };

type Area = { x: [number, number]; y: [number, number]; z: [number, number] };

/** Soft points of light that wander and pulse. */
export function fireflies(count: number, area: Area, { color = 0xffc27a, size = 0.1, seed = 5 } = {}) {
  const random = seeded(seed);
  const span = (range: [number, number]) => range[0] + random() * (range[1] - range[0]);
  const positions: number[] = [];
  const phases: number[] = [];
  for (let i = 0; i < count; i++) {
    positions.push(span(area.x), span(area.y), span(area.z));
    phases.push(random() * 100);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('phase', new Float32BufferAttribute(phases, 1));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new Color(color) },
      uSize: { value: size },
      uScale: glowScale,
    },
    vertexShader: /* glsl */ `
      attribute float phase;
      uniform float uTime;
      uniform float uSize;
      uniform float uScale;
      varying float vGlow;
      void main() {
        float t = uTime * 0.35 + phase;
        vec3 p = position + vec3(sin(t * 1.3) * 0.8, sin(t * 0.9 + phase) * 0.45, cos(t * 1.1) * 0.8);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vGlow = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(uTime * 2.1 + phase * 3.0), 3.0);
        gl_PointSize = uSize * uScale * projectionMatrix[1][1] / max(0.1, -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = smoothstep(0.32, 0.0, d);
        float halo = pow(max(0.0, 1.0 - d), 2.6) * 0.55;
        gl_FragColor = vec4(uColor * (core + halo) * vGlow, 1.0);
      }`,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return {
    points,
    animate(time: number) {
      material.uniforms.uTime!.value = time;
    },
  };
}
