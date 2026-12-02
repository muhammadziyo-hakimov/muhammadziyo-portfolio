import { Color, PlaneGeometry, Texture, Vector4 } from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

const RIPPLES = 24;

const vertexShader = /* glsl */ `
  uniform mat4 textureMatrix;
  varying vec4 vMirror;
  varying vec3 vSpot;
  void main() {
    vMirror = textureMatrix * vec4(position, 1.0);
    vSpot = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const fragmentShader = /* glsl */ `
  #define RIPPLES ${RIPPLES}
  uniform sampler2D tDiffuse;
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform vec3 color;
  uniform vec3 uBed;
  uniform vec4 uRipples[RIPPLES]; // x, z, birth time, strength
  varying vec4 vMirror;
  varying vec3 vSpot;

  void main() {
    vec2 p = vSpot.xz;
    vec2 swell = texture2D(uNoise, p * vec2(0.045, 0.13) + vec2(uTime * 0.011, uTime * 0.017)).ra - 0.5;
    vec2 chop = texture2D(uNoise, p * vec2(0.075, 0.24) - vec2(uTime * 0.019, -uTime * 0.012)).ar - 0.5;
    vec2 slope = swell * 0.75 + chop * 0.4;

    vec2 rings = vec2(0.0);
    float glint = 0.0;
    for (int i = 0; i < RIPPLES; i++) {
      vec4 q = uRipples[i];
      float age = uTime - q.z;
      if (q.w <= 0.0 || age < 0.0 || age > 2.6) continue;
      vec2 d = p - q.xy;
      float dist = length(d);
      float x = dist - age * 0.95;
      float envelope = q.w * exp(-age * 1.55) * exp(-x * x * 11.0) * smoothstep(0.0, 0.12, age);
      float wave = sin(x * 21.0) * envelope;
      rings += d / (dist + 0.001) * wave;
      glint += wave;
    }

    vec3 view = normalize(cameraPosition - vSpot);
    float distanceFade = 1.0 / (1.0 + length(cameraPosition.xz - p) * 0.035);
    vec2 offset = (slope * 0.05 + rings * 0.085) * (0.45 + distanceFade);
    vec4 mirror = vMirror;
    mirror.xy += offset * mirror.w;
    // A slight vertical smear gives the reflection a liquid softness.
    vec3 reflection = texture2DProj(tDiffuse, mirror).rgb * 0.5;
    mirror.y += 0.006 * mirror.w;
    reflection += texture2DProj(tDiffuse, mirror).rgb * 0.3;
    mirror.y -= 0.014 * mirror.w;
    reflection += texture2DProj(tDiffuse, mirror).rgb * 0.2;

    float grazing = pow(1.0 - clamp(view.y, 0.0, 1.0), 4.0);
    float bed = texture2D(uNoise, p * 0.09 + slope * 0.03).r;
    vec3 shallow = mix(color, uBed, smoothstep(0.35, 0.75, bed) * (1.0 - grazing));
    vec3 result = mix(shallow, reflection * vec3(0.9, 0.9, 0.99), 0.52 + 0.42 * grazing);
    result += vec3(0.9, 0.86, 1.0) * glint * 0.13;
    result += vec3(1.0, 0.95, 0.97) * smoothstep(0.2, 0.42, slope.x + slope.y) * 0.075;
    // The far edge melts into the horizon haze.
    result = mix(result, vec3(0.13, 0.17, 0.4), smoothstep(30.0, 70.0, length(p - cameraPosition.xz)));
    gl_FragColor = vec4(result, 1.0);
    #include <colorspace_fragment>
  }`;

/** Shallow silver-lilac water: a planar reflection bent by slow swell and pointer ripples. */
export function water(noise: Texture, width: number, height: number) {
  const mesh = new Reflector(new PlaneGeometry(120, 90), {
    textureWidth: width,
    textureHeight: height,
    clipBias: 0.002,
    multisample: 0,
    shader: {
      name: 'Pool',
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        uNoise: { value: null },
        uTime: { value: 0 },
        uBed: { value: null },
        uRipples: { value: null },
      },
      vertexShader,
      fragmentShader,
    },
  });
  const uniforms = (mesh.material as import('three').ShaderMaterial).uniforms;
  const slots = Array.from({ length: RIPPLES }, () => new Vector4(0, 0, -10, 0));
  uniforms.color!.value = new Color(0x22306a);
  uniforms.uBed!.value = new Color(0x0f173c);
  uniforms.uNoise!.value = noise;
  uniforms.uRipples!.value = slots;
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(-15, 0, -8);
  let next = 0;

  return {
    mesh,
    ripple(x: number, z: number, time: number, strength: number) {
      slots[next]!.set(x, z, time, strength);
      next = (next + 1) % RIPPLES;
    },
    animate(time: number) {
      uniforms.uTime!.value = time;
    },
    calm() {
      for (const slot of slots) slot.w = 0;
    },
    resize(w: number, h: number) {
      mesh.getRenderTarget().setSize(w, h);
    },
    dispose() {
      mesh.dispose();
      mesh.geometry.dispose();
    },
  };
}
