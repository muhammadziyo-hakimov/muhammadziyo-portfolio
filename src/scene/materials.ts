import {
  BackSide,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Texture,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three';

/** Direction toward the sun: upper right, slightly in front. */
export const SUN = new Vector3(0.56, 0.72, 0.41).normalize();

export type PlasterOptions = {
  /** Darken toward the waterline at y = 0. */
  wet?: boolean;
  grain?: number;
};

/** Matte plaster with visible grain, painted in world space so no UVs are needed. */
export function plaster(color: number, noise: Texture, { wet = true, grain = 1 }: PlasterOptions = {}) {
  const material = new MeshLambertMaterial({ color });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: noise };
    shader.uniforms.uAmount = { value: grain };
    shader.uniforms.uWet = { value: wet ? 1 : 0 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;\nvarying vec3 vFace;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
         vSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vFace = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform sampler2D uGrain;
         uniform float uAmount;
         uniform float uWet;
         varying vec3 vSpot;
         varying vec3 vFace;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 face = abs(vFace);
         vec2 grainUv = face.y > 0.7 ? vSpot.xz : (face.x > face.z ? vSpot.zy : vSpot.xy);
         vec4 blotch = texture2D(uGrain, grainUv * 0.071);
         vec4 sand = texture2D(uGrain, grainUv * 0.83);
         diffuseColor.rgb *= 1.0 + uAmount * ((blotch.a - 0.5) * 0.13 + (blotch.r - 0.5) * 0.09 + (sand.g - 0.5) * 0.17);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         normal = normalize(normal + vec3(sand.r - 0.5, sand.b - 0.5, 0.0) * 0.22 * uAmount);`,
      )
      .replace(
        '#include <opaque_fragment>',
        `float lift = smoothstep(0.0, 2.1, vSpot.y);
         outgoingLight *= mix(vec3(1.0), mix(vec3(0.6, 0.66, 0.92), vec3(1.0), lift), uWet);
         // A damp line where the wall meets the pool.
         outgoingLight *= 1.0 - uWet * 0.2 * (1.0 - smoothstep(0.03, 0.12, vSpot.y));
         #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => 'plaster';
  return material;
}

const fogged = (uniforms: Record<string, { value: unknown }>) => UniformsUtils.merge([UniformsLib.fog, uniforms]);

/** Thin-film pearl: soft colour that slides as the viewing angle changes. */
export function opal() {
  return new ShaderMaterial({
    fog: true,
    uniforms: fogged({ uTime: { value: 0 }, uSun: { value: SUN.clone() } }),
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vSpot;
      #include <fog_pars_vertex>
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vSpot = world.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSun;
      varying vec3 vNormalW;
      varying vec3 vSpot;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(cameraPosition - vSpot);
        float facing = clamp(dot(n, v), 0.0, 1.0);
        float rim = pow(1.0 - facing, 2.0);
        float film = facing * 1.35 + n.y * 0.42 + n.x * 0.28 + sin(vSpot.y * 2.3 + vSpot.x * 1.7) * 0.16 + uTime * 0.025;
        vec3 spectrum = 0.5 + 0.5 * cos(6.28318 * (film + vec3(0.0, 0.33, 0.67)));
        vec3 pearl = mix(vec3(0.74, 0.66, 0.76), spectrum, 0.5);
        float light = max(dot(n, uSun), 0.0);
        vec3 color = pearl * (0.5 + 0.55 * light);
        vec3 r = reflect(-v, n);
        vec3 room = mix(vec3(0.1, 0.12, 0.3), vec3(0.42, 0.5, 0.9), smoothstep(-0.45, 0.55, r.y));
        color = mix(color, room, 0.22 + rim * 0.45);
        color += pow(max(dot(r, uSun), 0.0), 38.0) * 0.85;
        color += pow(max(dot(r, normalize(vec3(-0.7, 0.35, 0.6))), 0.0), 18.0) * 0.22;
        color += rim * rim * 0.45;
        // A little light of its own, so the pearl glows at night.
        color += spectrum * 0.12;
        gl_FragColor = vec4(color, 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Lavender sky with slow, soft cloud. */
export function sky(noise: Texture, radius = 130) {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uNoise: { value: noise },
      uTime: { value: 0 },
      uHorizon: { value: new Color(0x34437f) },
      uLow: { value: new Color(0x18214f) },
      uHigh: { value: new Color(0x060a22) },
      uCloud: { value: new Color(0x2a3570) },
      uNight: { value: 1 },
      uMoon: { value: new Vector3(-0.41, 0.205, -0.89).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform vec3 uHorizon, uLow, uHigh, uCloud;
      uniform float uNight;
      uniform vec3 uMoon;
      varying vec3 vDirection;
      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      void main() {
        vec3 d = normalize(vDirection);
        float h = max(d.y, 0.0);
        vec3 color = mix(uHorizon, uLow, smoothstep(0.0, 0.14, h));
        color = mix(color, uHigh, smoothstep(0.1, 0.55, h));
        vec2 p = d.xz / (h + 0.28);
        float cloud = texture2D(uNoise, p * vec2(0.11, 0.2) + vec2(uTime * 0.0021, 0.13)).a * 0.7
                    + texture2D(uNoise, p * vec2(0.31, 0.46) - vec2(uTime * 0.0034, 0.0)).r * 0.3;
        color = mix(color, uCloud, smoothstep(0.47, 0.68, cloud) * mix(0.75, 0.35, uNight));
        // Stars that twinkle, and a moon with a soft halo.
        vec3 cell = floor(d * 230.0);
        vec3 local = fract(d * 230.0) - 0.5;
        float star = step(0.9962, hash3(cell)) * smoothstep(0.5, 0.0, length(local) * 1.6);
        float twinkle = 0.55 + 0.45 * sin(uTime * 1.6 + hash3(cell + 7.0) * 40.0);
        color += vec3(0.86, 0.9, 1.0) * star * twinkle * smoothstep(0.04, 0.3, h) * uNight * (1.0 - smoothstep(0.5, 0.72, cloud));
        float m = dot(d, uMoon);
        color += (vec3(1.0, 0.97, 0.9) * smoothstep(0.99935, 0.99955, m)
          + vec3(0.5, 0.58, 0.95) * pow(max(m, 0.0), 220.0) * 0.45
          + vec3(0.25, 0.3, 0.6) * pow(max(m, 0.0), 14.0) * 0.18) * uNight;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(new SphereGeometry(radius, 32, 20), material);
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return mesh;
}

/** A soft dark patch laid just above a surface where two things touch. */
export function contactShadow(map: Texture, width: number, depth: number, opacity = 0.4) {
  const mesh = new Mesh(
    new PlaneGeometry(width, depth),
    new MeshBasicMaterial({
      color: 0x02040e,
      alphaMap: map,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  return mesh;
}
