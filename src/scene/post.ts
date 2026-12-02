import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  HalfFloatType,
  Mesh,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

const fragmentShader = /* glsl */ `
  uniform sampler2D tRoom;
  uniform sampler2D tWorld;
  uniform float uTime;
  uniform float uAspect;
  uniform float uPortal;
  uniform vec2 uCenter;
  uniform float uLine;   // height of the waterline on screen, 0 bottom to 1 top
  uniform float uWet;
  uniform vec3 uMist;
  uniform float uGrain;
  uniform float uHaze;
  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  void main() {
    vec2 uv = vUv;
    float wobble = sin(uv.x * 17.0 + uTime * 5.0) * 0.008 + sin(uv.x * 43.0 - uTime * 7.0) * 0.0035;
    float line = uLine + wobble;
    float under = (1.0 - smoothstep(line - 0.006, line + 0.006, uv.y)) * uWet;
    uv += under * vec2(sin(uv.y * 38.0 + uTime * 4.0) * 0.008, sin(uv.x * 29.0 + uTime * 3.0) * 0.006);

    vec2 c = uv - 0.5;
    vec2 fringe = c * dot(c, c) * 0.0085;
    vec3 color = vec3(
      texture2D(tRoom, uv + fringe).r,
      texture2D(tRoom, uv).g,
      texture2D(tRoom, uv - fringe).b
    );

    // A thin night haze lifts the shadows in the open-air rooms.
    color = mix(color, vec3(0.08, 0.11, 0.27), uHaze);
    color = mix(color, uMist, under * 0.46);
    color += exp(-pow((vUv.y - line) * 75.0, 2.0)) * uWet * 0.3;

    if (uPortal > 0.0) {
      vec2 q = (vUv - uCenter) * vec2(uAspect, 1.0);
      vec2 far = max(uCenter, 1.0 - uCenter) * vec2(uAspect, 1.0);
      float radius = uPortal * (length(far) + 0.02);
      float d = length(q);
      float inside = 1.0 - smoothstep(radius - 0.004, radius + 0.004, d);
      color = mix(color, texture2D(tWorld, vUv).rgb, inside);
      color += vec3(0.75, 0.66, 0.9) * exp(-pow((d - radius) * 55.0, 2.0)) * 0.6 * (1.0 - step(0.999, uPortal));
    }

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>

    vec2 v = vUv - 0.5;
    gl_FragColor.rgb *= 1.0 - 0.26 * smoothstep(0.36, 0.8, length(v * vec2(1.0, 0.92)));
    float grain = hash(gl_FragCoord.xy + floor(uTime * 12.0) * 19.19) - 0.5;
    gl_FragColor.rgb += grain * uGrain;
  }`;

/** One full-screen pass: portal, waterline, a little lens fringe, vignette and grain. */
export function compositor(width: number, height: number, samples: number) {
  const target = () => new WebGLRenderTarget(width, height, { type: HalfFloatType, samples });
  const room = target();
  const world = target();
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tRoom: { value: room.texture },
      tWorld: { value: world.texture },
      uTime: { value: 0 },
      uAspect: { value: width / height },
      uPortal: { value: 0 },
      uCenter: { value: new Vector2(0.5, 0.06) },
      uLine: { value: -1 },
      uWet: { value: 0 },
      uMist: { value: new Color(0x17214c) },
      uGrain: { value: 0.035 },
      uHaze: { value: 0.06 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = position.xy * 0.5 + 0.5;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader,
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new Mesh(geometry, material);
  quad.frustumCulled = false;
  const scene = new Scene();
  scene.add(quad);
  const camera = new OrthographicCamera();

  return {
    room,
    world,
    uniforms: material.uniforms,
    draw(renderer: WebGLRenderer) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    resize(w: number, h: number) {
      room.setSize(w, h);
      world.setSize(w, h);
      material.uniforms.uAspect!.value = w / h;
    },
    dispose() {
      room.dispose();
      world.dispose();
      material.dispose();
      geometry.dispose();
    },
  };
}
