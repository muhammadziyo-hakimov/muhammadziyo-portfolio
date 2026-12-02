import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
import type { SceneView } from './bridge';
import { ROOM_X } from './contactRoom';
import { GALLERY_Y } from './gallery';

export type Pose = {
  position: Vector3;
  target: Vector3;
  fov: number;
  /** Lens shift: negative values move the room down the screen. */
  shift: number;
};

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

type Shot = [position: [number, number, number], target: [number, number, number], fov: number, shift: number];

const SHOTS: Record<Exclude<SceneView, 'world'>, { wide: Shot; tall: Shot }> = {
  home: {
    wide: [[0, 2.05, 12.2], [0, 2.05, 0], 38, 0.012],
    tall: [[0.75, 2.5, 15.6], [0.75, 2.5, 0], 53, -0.14],
  },
  contact: {
    wide: [[ROOM_X, 2.75, 10.2], [ROOM_X, 2.75, 0], 38, 0],
    tall: [[ROOM_X + 0.4, 3.1, 15], [ROOM_X + 0.4, 3.1, 0], 50, -0.14],
  },
  projects: {
    wide: [[0, GALLERY_Y + 5.2, 13], [0, GALLERY_Y + 5.2, 0], 46, -0.05],
    tall: [[0, GALLERY_Y + 5.2, 15], [0, GALLERY_Y + 5.2, 0], 62, -0.05],
  },
};

/** 0 for portrait screens, 1 for landscape, with a gentle blend between. */
export const landscapeness = (aspect: number) => MathUtils.smoothstep(aspect, 0.62, 1.35);

export function poseFor(view: Exclude<SceneView, 'world'>, aspect: number): Pose {
  const { wide, tall } = SHOTS[view];
  const t = landscapeness(aspect);
  const mix = (a: [number, number, number], b: [number, number, number]) => v(...a).lerp(v(...b), t);
  return {
    position: mix(tall[0], wide[0]),
    target: mix(tall[1], wide[1]),
    fov: MathUtils.lerp(tall[2], wide[2], t),
    shift: MathUtils.lerp(tall[3], wide[3], t),
  };
}

type Waypoint = { position: Vector3; target: Vector3 };

/** The way through the left arch into the next room, in order from the courtyard. */
const THROUGH_ARCH: Waypoint[] = [
  { position: v(-2.3, 2.15, 4.3), target: v(-8.6, 2.3, -3.2) },
  // From the doorway onward the gaze holds the room being entered.
  { position: v(-5.5, 2.35, -1.5), target: v(-22, 2.35, -3.2) },
  { position: v(-10.2, 2.45, -2.6), target: v(-29.6, 2.3, -1.4) },
  { position: v(-20.5, 2.65, 5.8), target: v(-30, 2.5, -0.6) },
];

/** The way down through the surface of the pool. */
const DIVE: Waypoint[] = [
  { position: v(0, 0.5, 9.6), target: v(0, -1.7, 0) },
  { position: v(0, -5.5, 11.2), target: v(0, -9.5, 0) },
];

type Zone = 'courtyard' | 'room' | 'deep';

function zoneOf(p: Vector3): Zone {
  if (p.y < -1.5) return 'deep';
  // Which side of the arch wall is the camera on? Its front faces (0.64, 0.77).
  const front = (p.x + 10.8) * 0.639 + (p.z - 2.9) * 0.769;
  return p.x < -3.5 && front < -0.2 ? 'room' : 'courtyard';
}

/**
 * Builds the way from wherever the camera is now (possibly mid-flight) to a
 * destination, always passing through the doorway between zones.
 */
export function route(from: Pose, to: Pose) {
  const start = zoneOf(from.position);
  const end = zoneOf(to.position);
  const leave: Record<Zone, Waypoint[]> = { courtyard: [], room: [...THROUGH_ARCH].reverse(), deep: [...DIVE].reverse() };
  const arrive: Record<Zone, Waypoint[]> = { courtyard: [], room: THROUGH_ARCH, deep: DIVE };
  let between = start === end ? [] : [...leave[start], ...arrive[end]];

  // An interrupted move must not double back to a doorway it has already passed.
  const resting = from.position.z > 8 && start === 'courtyard';
  if (between.length > 0 && !resting) {
    const distances = between.map((point) => point.position.distanceTo(from.position));
    let first = distances.indexOf(Math.min(...distances));
    const here = between[first]!.position;
    const next = between[first + 1]?.position ?? to.position;
    if (from.position.distanceTo(next) < here.distanceTo(next) || distances[first]! < 0.6) first += 1;
    between = between.slice(first);
  }

  const curve = (points: Vector3[]) => new CatmullRomCurve3(points, false, 'centripetal');
  return {
    position: curve([from.position.clone(), ...between.map((p) => p.position), to.position]),
    target: curve([from.target.clone(), ...between.map((p) => p.target), to.target]),
    direct: between.length === 0,
  };
}
