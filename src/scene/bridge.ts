/**
 * The pages talk to the 3D scene through this object. Values are remembered,
 * so they apply correctly even when the engine finishes loading later.
 */
export type SceneView = 'home' | 'projects' | 'contact' | 'world';

export type Engine = {
  setView: (view: SceneView, options: { immediate: boolean }) => void;
  setSuspended: (suspended: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  setGalleryScroll: (rows: number) => void;
  setWorldPan: (x: number, y: number) => void;
  setPortalOrigin: (x: number, y: number) => void;
  dispose: () => void;
};

const state = {
  engine: null as Engine | null,
  view: 'home' as SceneView,
  suspended: false,
  reduced: false,
  gallery: 0,
  pan: [0, 0] as [number, number],
  portal: [0.5, 0.06] as [number, number],
};

export const bridge = {
  get current() {
    return { ...state };
  },
  attach(engine: Engine) {
    state.engine = engine;
    engine.setReducedMotion(state.reduced);
    engine.setPortalOrigin(...state.portal);
    engine.setGalleryScroll(state.gallery);
    engine.setWorldPan(...state.pan);
    engine.setView(state.view, { immediate: true });
    engine.setSuspended(state.suspended);
  },
  detach(engine: Engine) {
    if (state.engine === engine) state.engine = null;
  },
  setView(view: SceneView, options: { immediate: boolean }) {
    state.view = view;
    state.engine?.setView(view, options);
  },
  setSuspended(suspended: boolean) {
    state.suspended = suspended;
    state.engine?.setSuspended(suspended);
  },
  setReducedMotion(reduced: boolean) {
    state.reduced = reduced;
    state.engine?.setReducedMotion(reduced);
  },
  setGalleryScroll(rows: number) {
    state.gallery = rows;
    state.engine?.setGalleryScroll(rows);
  },
  setWorldPan(x: number, y: number) {
    state.pan = [x, y];
    state.engine?.setWorldPan(x, y);
  },
  setPortalOrigin(x: number, y: number) {
    state.portal = [x, y];
    state.engine?.setPortalOrigin(x, y);
  },
};
