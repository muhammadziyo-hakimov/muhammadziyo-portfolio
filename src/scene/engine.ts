import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  MathUtils,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Mesh,
  type Material,
} from 'three';
import type { Engine, SceneView } from './bridge';
import { landscapeness, poseFor, route, type Pose } from './cameras';
import { contactRoom } from './contactRoom';
import { courtyard } from './courtyard';
import { gallery } from './gallery';
import { globeRoom } from './globe';
import { sky, SUN } from './materials';
import { glowScale } from './fireflies';
import { drifting } from './petals';
import { compositor } from './post';
import { noiseTexture, shadowTextures } from './textures';
import { water } from './water';

type Hooks = { onReady: () => void; onLost: () => void; onRestored: () => void };

const TRAVEL = 1.15; // seconds of camera movement between rooms
const PORTAL = 0.95;
// Ease in and out, with a start quick enough to answer the click at once.
const ease = (t: number) => (t < 0.5 ? (2 * t) ** 2.2 / 2 : 1 - (2 - 2 * t) ** 2.2 / 2);
const nextFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

declare global {
  interface Window {
    __scene?: { inspect: () => Record<string, unknown> };
  }
}

export async function createEngine(canvas: HTMLCanvasElement, hooks: Hooks): Promise<Engine> {
  const capture = new URLSearchParams(window.location.search).has('capture');
  const small = Math.min(window.screen.width, window.screen.height) < 760;
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  // ---- Build the rooms a piece at a time so the page stays responsive ----
  const noise = noiseTexture();
  const shadows = shadowTextures();
  const scene = new Scene();
  const mist = new Color(0x0c1431);
  const fog = new Fog(mist.clone(), 400, 500);
  scene.fog = fog;

  const heaven = sky(noise);
  const home = courtyard(noise, shadows);
  await nextFrame();
  const room = contactRoom(noise, shadows);
  await nextFrame();
  const deep = gallery(noise);
  const petals = drifting(16, { x: [-7, 8], y: [0.05, 8], z: [-1.5, 8] });
  home.group.add(petals.mesh);
  const roomPetals = drifting(8, { x: [-35, -24], y: [0.05, 7], z: [-2, 6] }, { seed: 44 });
  room.group.add(roomPetals.mesh);

  let width = Math.max(1, canvas.clientWidth);
  let height = Math.max(1, canvas.clientHeight);
  const maxRatio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.6);
  let ratio = maxRatio;
  const pool = water(noise, 512, 512);
  scene.add(heaven, home.group, room.group, deep.group, pool.mesh);

  const hemisphere = new HemisphereLight(0x3a4a8e, 0x070a1c, 1.5);
  const sun = new DirectionalLight(0xd4deff, 2.7);
  const focus = new Vector3(-13, 1, -1);
  sun.position.copy(SUN).multiplyScalar(60).add(focus);
  sun.target.position.copy(focus);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 24, bottom: -20, near: 20, far: 110 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = small ? 3 : 5;
  scene.add(hemisphere, sun, sun.target);

  const world = globeRoom();
  const camera = new PerspectiveCamera(38, width / height, 0.1, 400);
  const post = compositor(width, height, small ? 2 : 4);
  if (capture) post.uniforms.uGrain!.value = 0.01;

  // ---- State ----
  let view: SceneView = 'home';
  let room3d: Exclude<SceneView, 'world'> = 'home';
  let reduced = false;
  let suspended = false;
  let disposed = false;
  let lost = false;
  let frame = 0;
  let frames = 0;
  let last = performance.now();
  let time = capture ? 4 : 0;
  let pose: Pose = poseFor('home', width / height);
  let journey: { path: ReturnType<typeof route>; from: Pose; to: Pose; start: number } | null = null;
  let portal = 0;
  let portalGoal = 0;
  let galleryRows = 0;
  const pan = new Vector2();
  const pointer = new Vector2();
  const parallax = new Vector2();

  const clonePose = (p: Pose): Pose => ({ position: p.position.clone(), target: p.target.clone(), fov: p.fov, shift: p.shift });

  // The shadow map is baked, so it is baked again whenever the rooms are rearranged.
  let shadowsStale = false;
  const frameRooms = () => {
    const portrait = landscapeness(width / height) < 0.5;
    if (home.frame(portrait)) shadowsStale = true;
    room.frame(portrait);
  };
  const bakeShadows = () => {
    const groups = [home.group, room.group];
    const visible = groups.map((group) => group.visible);
    for (const group of groups) group.visible = true;
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(post.room);
    renderer.render(scene, camera);
    groups.forEach((group, i) => (group.visible = visible[i]!));
    shadowsStale = false;
  };

  const resize = () => {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    glowScale.value = h * 0.5;
    post.resize(w, h);
    pool.resize(Math.round(w * (small ? 0.45 : 0.55)), Math.round(h * (small ? 0.45 : 0.55)));
    world.resize(width / height);
    frameRooms();
    const settled = poseFor(room3d, width / height);
    if (journey) {
      journey.to = settled;
      journey.path = route(journey.from, settled);
    } else pose = settled;
  };

  const placeCamera = () => {
    camera.position.copy(pose.position);
    const still = room3d === 'projects' || reduced || capture;
    if (!still) {
      camera.position.x += parallax.x * 0.2;
      camera.position.y += parallax.y * 0.1;
    }
    camera.aspect = width / height;
    camera.fov = pose.fov;
    camera.lookAt(pose.target);
    camera.setViewOffset(width, height, 0, pose.shift * height, width, height);
    camera.updateProjectionMatrix();
  };

  const update = (now: number, dt: number) => {
    if (!reduced && !capture) time += dt;
    if (journey) {
      const t = MathUtils.clamp((now - journey.start) / (TRAVEL * 1000), 0, 1);
      const e = ease(t);
      if (journey.path.direct) {
        pose.position.lerpVectors(journey.from.position, journey.to.position, e);
        pose.target.lerpVectors(journey.from.target, journey.to.target, e);
      } else {
        // Even speed along the path, with the gaze keeping step.
        const along = journey.path.position.getUtoTmapping(e, 0); // 0 means "use e as the fraction"
        journey.path.position.getPoint(along, pose.position);
        journey.path.target.getPoint(along, pose.target);
      }
      pose.fov = MathUtils.lerp(journey.from.fov, journey.to.fov, e);
      pose.shift = MathUtils.lerp(journey.from.shift, journey.to.shift, e);
      if (t >= 1) {
        pose = clonePose(journey.to);
        journey = null;
      }
    }
    portal = portalGoal > portal ? Math.min(portalGoal, portal + dt / PORTAL) : Math.max(portalGoal, portal - dt / PORTAL);
    parallax.lerp(pointer, 1 - Math.exp(-dt * 2.4));
    placeCamera();

    // The water covers the lens while the camera crosses the surface.
    const y = camera.position.y;
    const crossing = journey !== null && y < 1.6;
    post.uniforms.uLine!.value = MathUtils.clamp((1.6 - y) / 2.5, -0.2, 1.3);
    post.uniforms.uWet!.value = crossing ? MathUtils.clamp(1 - (-1.5 - y) / 7, 0, 1) : 0;
    post.uniforms.uPortal!.value = ease(portal);
    post.uniforms.uTime!.value = time;

    const below = y < -1.8;
    const travellingSideways = camera.position.x < -1 || (journey !== null && journey.to.position.x < -9);
    home.group.visible = !below && camera.position.x > -16;
    room.group.visible = !below && (room3d === 'contact' || travellingSideways);
    pool.mesh.visible = !below;
    heaven.visible = !below;
    deep.group.visible = y < -0.5;
    // The arcade rises to meet a diving camera, so its arches show through the veil.
    deep.follow(y - poseFor('projects', width / height).position.y);
    scene.background = below ? mist : null;
    fog.near = below ? 10 : 400;
    fog.far = below ? 53 : 500;
    hemisphere.color.set(below ? 0x5b6fc4 : 0x3a4a8e);
    hemisphere.groundColor.set(below ? 0x0d1230 : 0x070a1c);
    hemisphere.intensity = below ? 1.7 : 1.5;
    sun.intensity = below ? 1.3 : 2.7;
    post.uniforms.uHaze!.value = below ? 0.02 : 0.045;

    (heaven.material as import('three').ShaderMaterial).uniforms.uTime!.value = time;
    if (home.group.visible) {
      home.animate(time);
      petals.animate(time);
    }
    if (room.group.visible) {
      room.animate(time);
      roomPetals.animate(time);
    }
    if (deep.group.visible) {
      deep.scroll(reduced ? 0 : galleryRows);
      deep.animate(time + galleryRows * 3);
    }
    pool.animate(time);
    world.animate(time, pan.x, pan.y);
  };

  const draw = () => {
    if (shadowsStale) bakeShadows();
    if (portal < 1) {
      renderer.setRenderTarget(post.room);
      renderer.render(scene, camera);
    }
    if (portal > 0) {
      renderer.setRenderTarget(post.world);
      renderer.render(world.scene, world.camera);
    }
    post.draw(renderer);
    frames++;
  };

  // ---- Loop: runs only when there is something to see ----
  let slow = 0;
  const running = () => !disposed && !suspended && !lost && !document.hidden;
  const tick = (now: number) => {
    frame = 0;
    if (!running()) return;
    const raw = (now - last) / 1000;
    const dt = Math.min(0.05, Math.max(0, raw));
    last = now;
    update(now, dt);
    draw();
    // Reduced motion draws single frames on demand: the water holds still.
    if (reduced || capture) return;
    // Lower the resolution once if this device cannot keep up.
    slow = raw > 0.034 && raw < 0.5 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 90 && ratio > 0.75) {
      slow = 0;
      ratio = Math.max(0.75, ratio * 0.78);
      resize();
    }
    frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame || !running()) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const sleep = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  // ---- Pointer: gentle parallax and a local ripple ----
  const raycaster = new Raycaster();
  const surface = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3();
  const lastRipple = new Vector3(1e6, 0, 0);
  let lastRippleAt = 0;
  const onPointer = (event: PointerEvent) => {
    if (reduced || !running()) return;
    const x = (event.clientX / window.innerWidth) * 2 - 1;
    const y = -(event.clientY / canvas.clientHeight) * 2 + 1;
    if (event.pointerType === 'mouse') pointer.set(x, y * -0.6);
    if (view !== 'home' && view !== 'contact') return;
    raycaster.setFromCamera(new Vector2(x, y), camera);
    if (!raycaster.ray.intersectPlane(surface, hit) || hit.distanceTo(camera.position) > 28) return;
    const pressed = event.type === 'pointerdown';
    const moved = hit.distanceTo(lastRipple);
    if (!pressed && (moved < 0.16 || (moved < 0.7 && time - lastRippleAt < 0.09))) return;
    pool.ripple(hit.x, hit.z, time, pressed ? 1 : MathUtils.clamp(moved * 1.4, 0.35, 0.75));
    lastRipple.copy(hit);
    lastRippleAt = time;
  };

  const onVisibility = () => (document.hidden ? sleep() : wake());
  const onResize = () => {
    resize();
    wake();
  };
  const onContextLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    sleep();
    hooks.onLost();
  };
  const onContextRestored = () => {
    lost = false;
    shadowsStale = true;
    hooks.onRestored();
    wake();
  };

  // ---- First frame: every room visible once so shadows are complete ----
  resize();
  placeCamera();
  await renderer.compileAsync(scene, camera);
  if (disposed) throw new Error('disposed');
  bakeShadows();

  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  window.__scene = {
    inspect: () => ({
      view,
      frames,
      running: frame !== 0,
      travelling: journey !== null,
      portal,
      position: camera.position.toArray().map((n) => Math.round(n * 100) / 100),
      gallery: galleryRows,
      pan: [pan.x, pan.y],
      calls: renderer.info.render.calls,
      reduced,
    }),
  };

  let announced = false;
  const announce = () => {
    if (announced) return;
    announced = true;
    requestAnimationFrame(() => requestAnimationFrame(() => !disposed && hooks.onReady()));
  };

  return {
    setView(next, { immediate }) {
      const changed = next !== view;
      view = next;
      portalGoal = next === 'world' ? 1 : 0;
      if (immediate || reduced) portal = portalGoal;
      if (next !== 'world') {
        const destination = poseFor(next, width / height);
        const moving = next !== room3d || journey !== null;
        room3d = next;
        if (immediate || reduced) {
          journey = null;
          pose = destination;
        } else if (moving && changed) {
          const from = clonePose(pose);
          journey = { path: route(from, destination), from, to: destination, start: performance.now() };
        }
      } else if (immediate || reduced) journey = null;
      wake();
      announce();
    },
    setSuspended(next) {
      suspended = next;
      if (next) sleep();
      else wake();
    },
    setReducedMotion(next) {
      reduced = next;
      if (next) {
        pool.calm();
        pointer.set(0, 0);
        parallax.set(0, 0);
        portal = portalGoal;
        if (journey) {
          pose = clonePose(journey.to);
          journey = null;
        }
      }
      wake();
    },
    setGalleryScroll(rows) {
      galleryRows = rows;
      wake();
    },
    setWorldPan(x, y) {
      pan.set(x, y);
      wake();
    },
    setPortalOrigin(x, y) {
      (post.uniforms.uCenter!.value as Vector2).set(x, y);
    },
    dispose() {
      disposed = true;
      sleep();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      for (const s of [scene, world.scene]) {
        s.traverse((object) => {
          const mesh = object as Mesh;
          mesh.geometry?.dispose();
          if (mesh.material) ([] as Material[]).concat(mesh.material).forEach((m) => m.dispose());
        });
      }
      pool.dispose();
      post.dispose();
      noise.dispose();
      shadows.round.dispose();
      shadows.edge.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
