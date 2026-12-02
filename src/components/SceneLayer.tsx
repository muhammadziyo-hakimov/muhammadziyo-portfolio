import { useEffect, useRef, useState } from 'react';
import { bridge, type SceneView } from '../scene/bridge';
import { useSite } from '../state';

const STILL_VIEWS: SceneView[] = ['home', 'projects', 'contact', 'world'];

function supportsWebGL(): boolean {
  if (new URLSearchParams(window.location.search).has('fallback')) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

/**
 * The background of every route: original stills of each room, shown at once,
 * with the live WebGL canvas fading in above them when it is ready.
 */
export function SceneLayer({ view, covered }: { view: SceneView; covered: boolean }) {
  const { scene, setScene, reducedMotion } = useSite();
  const host = useRef<HTMLDivElement>(null);
  // Stills load when first needed, then stay mounted so they can cross-fade.
  const [seen, setSeen] = useState<SceneView[]>([view]);
  if (!seen.includes(view)) setSeen([...seen, view]);

  useEffect(() => {
    bridge.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    if (!supportsWebGL()) {
      setScene('unavailable');
      return;
    }
    let cancelled = false;
    let dispose: (() => void) | undefined;
    // A fresh canvas per engine: a disposed WebGL context cannot be reused.
    const canvas = document.createElement('canvas');
    canvas.className = 'scene-canvas';
    host.current!.append(canvas);

    import('../scene/engine')
      .then(({ createEngine }) =>
        createEngine(canvas, {
          onReady: () => !cancelled && setScene('ready'),
          onLost: () => !cancelled && setScene('unavailable'),
          onRestored: () => !cancelled && setScene('ready'),
        }),
      )
      .then((engine) => {
        if (cancelled) {
          engine.dispose();
          return;
        }
        bridge.attach(engine);
        dispose = () => {
          bridge.detach(engine);
          engine.dispose();
        };
      })
      .catch((error: unknown) => {
        console.warn('3D scene unavailable, showing stills instead.', error);
        if (!cancelled) setScene('unavailable');
      });

    return () => {
      cancelled = true;
      dispose?.();
      canvas.remove();
    };
  }, [setScene]);

  return (
    <div className="scene" data-status={scene} data-view={view} data-covered={covered || undefined} aria-hidden="true">
      <div className="stills">
        {STILL_VIEWS.filter((v) => seen.includes(v)).map((v) => (
          <picture key={v} className="still" data-active={v === view || undefined}>
            <source media="(max-aspect-ratio: 1/1)" srcSet={`/stills/${v}-tall.webp`} />
            <img src={`/stills/${v}-wide.webp`} alt="" decoding="async" draggable={false} />
          </picture>
        ))}
        {scene === 'unavailable' && (
          <>
            {view === 'home' && (
              // The pool again, drifting a few pixels over itself. Only the home still has
              // open water along its lower edge; elsewhere the copy would double outlines.
              <picture className="still-water">
                <source media="(max-aspect-ratio: 1/1)" srcSet="/stills/home-tall.webp" />
                <img src="/stills/home-wide.webp" alt="" draggable={false} />
              </picture>
            )}
            <div className="still-petals" data-show={view === 'home' || undefined}>
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} />
              ))}
            </div>
          </>
        )}
      </div>
      <div className="canvas-host" ref={host} />
      {scene === 'unavailable' && <div className="still-finish" />}
    </div>
  );
}
