import { useEffect, useRef } from 'react';
import type { Project } from '../content';
import { galleryMemory, rememberGallery } from '../galleryMemory';
import { bridge } from '../scene/bridge';
import { ProjectTile } from './ProjectTile';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
/** Wraps value into [from, from + size). */
const wrap = (value: number, size: number, from: number) => ((((value - from) % size) + size) % size) + from;

/**
 * Rows of work arrive from the fog along the depth axis and recycle.
 * Each project has exactly one focusable link; the repeats that make the loop
 * seamless are hidden from assistive technology and the tab order.
 */
export function DepthGallery({ projects, columns }: { projects: Project[]; columns: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLElement | null)[]>([]);
  const rail = useRef<(HTMLElement | null)[]>([]);
  const controls = useRef({ goTo: (_row: number) => {}, dragged: false });

  const count = projects.length;
  // One turn shows each project once; a short last row sits centred.
  const period = Math.ceil(count / columns);
  const total = period * Math.ceil(4 / period); // enough rows to recycle unseen

  useEffect(() => {
    const element = stage.current!;
    let target = galleryMemory().position;
    const start = target;
    let position = target;
    let frame = 0;
    let last = 0;
    let snapTimer = 0;
    let drag: { id: number; y: number; startY: number; time: number; velocity: number } | null = null;

    const draw = () => {
      const rowHeight = rows.current[0]?.offsetHeight || 360;
      const narrow = columns === 1;
      const stepY = rowHeight * (narrow ? 1.34 : 1.56);
      const depth = narrow ? 260 : 620;
      rows.current.forEach((row, index) => {
        if (!row) return;
        const d = wrap(index - position, total, -1.5);
        let y: number;
        let z: number;
        let opacity: number;
        let fog: number;
        let tilt: number;
        if (d >= 0) {
          y = d * stepY;
          z = -d * depth;
          opacity = d < 1 ? 1 : clamp(1 - (d - 1) * 1.1, 0, 1);
          fog = clamp(d * 0.52, 0, 0.9);
          // Distant rows lie back a little and straighten as they arrive.
          tilt = clamp(d * 6, 0, 14);
        } else {
          // Passing the viewer: closer, upward and gone.
          y = d * stepY * 0.62;
          z = -d * 360;
          opacity = clamp(1 + d * 1.3, 0, 1);
          fog = 0;
          tilt = clamp(d * 10, -12, 0);
        }
        row.style.transform = `translate3d(0, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg)`;
        row.style.opacity = opacity.toFixed(3);
        row.style.setProperty('--fog', fog.toFixed(3));
        row.style.zIndex = String(1000 - Math.round(d * 100));
        row.style.pointerEvents = opacity < 0.35 || d > 1.35 ? 'none' : '';
        row.dataset.focal = String(Math.abs(d) < 0.5);
      });
      const focal = ((Math.round(position) % period) + period) % period;
      rail.current.forEach((item, k) => {
        if (item) item.dataset.active = String(Math.floor(k / columns) === focal);
      });
      bridge.setGalleryScroll(position);
      element.dataset.position = position.toFixed(3);
      element.dataset.moved = String(Math.abs(position - start) > 0.25);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      position += (target - position) * (drag ? 1 : 1 - Math.exp(-dt * 8.5));
      if (Math.abs(target - position) < 0.0006) position = target;
      draw();
      frame = position === target ? 0 : requestAnimationFrame(tick);
    };

    const run = () => {
      rememberGallery({ position: Math.round(target) });
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const snapSoon = () => {
      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(() => {
        target = Math.round(target);
        run();
      }, 170);
    };

    const step = (rowsToMove: number) => {
      target = Math.round(target) + rowsToMove;
      run();
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? window.innerHeight : 1;
      target += clamp(event.deltaY * unit, -240, 240) / 520;
      run();
      snapSoon();
    };

    const onKey = (event: KeyboardEvent) => {
      const from = event.target as HTMLElement;
      if (from.closest('.menu, .gate, input, textarea, select') || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === ' ' && from.closest('a, button')) return;
      if (event.key === 'ArrowDown' || event.key === 'PageDown' || (event.key === ' ' && !event.shiftKey)) step(1);
      else if (event.key === 'ArrowUp' || event.key === 'PageUp' || (event.key === ' ' && event.shiftKey)) step(-1);
      else return;
      event.preventDefault();
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      controls.current.dragged = false;
      window.clearTimeout(snapTimer);
      drag = { id: event.pointerId, y: event.clientY, startY: event.clientY, time: event.timeStamp, velocity: 0 };
    };

    const onMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (!controls.current.dragged) {
        if (Math.abs(event.clientY - drag.startY) < 7) return;
        controls.current.dragged = true;
        element.setPointerCapture(event.pointerId);
        element.dataset.dragging = 'true';
      }
      const rowHeight = rows.current[0]?.offsetHeight || 360;
      const delta = -(event.clientY - drag.y) / rowHeight;
      const dt = Math.max(8, event.timeStamp - drag.time) / 1000;
      drag.velocity = drag.velocity * 0.3 + (delta / dt) * 0.7;
      drag.y = event.clientY;
      drag.time = event.timeStamp;
      target += delta;
      run();
    };

    const onUp = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (controls.current.dragged) {
        const velocity = event.timeStamp - drag.time > 90 ? 0 : drag.velocity;
        target = Math.round(target + clamp(velocity * 0.22, -1.4, 1.4));
        drag = null;
        delete element.dataset.dragging;
        run();
      } else drag = null;
    };

    controls.current.goTo = (row: number) => {
      // The nearest turn of the loop that shows this row.
      target = row + total * Math.round((target - row) / total);
      run();
    };

    const page = element.closest<HTMLElement>('.projects')!;
    page.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', draw);
    element.addEventListener('pointerdown', onDown);
    element.addEventListener('pointermove', onMove);
    element.addEventListener('pointerup', onUp);
    element.addEventListener('pointercancel', onUp);
    draw();

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(snapTimer);
      page.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', draw);
      element.removeEventListener('pointerdown', onDown);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerup', onUp);
      element.removeEventListener('pointercancel', onUp);
    };
  }, [columns, total, period]);

  return (
    <div
      className="depth"
      ref={stage}
      onClickCapture={(event) => {
        // A drag that ends on a tile is not a click.
        if (controls.current.dragged && event.detail !== 0) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <ul className="depth-rows" data-columns={columns}>
        {Array.from({ length: total }, (_, row) => (
          <li
            key={row}
            className="depth-row"
            ref={(node) => {
              rows.current[row] = node;
            }}
          >
            {projects.slice((row % period) * columns, ((row % period) + 1) * columns).map((project, column, cells) => {
              const original = row < period;
              return (
                <div
                  key={column}
                  className="depth-cell"
                  data-single={cells.length < columns || undefined}
                  aria-hidden={original ? undefined : true}
                  style={{ '--n': Math.min(row * columns + column, 6) } as React.CSSProperties}
                >
                  <ProjectTile
                    project={project}
                    tabIndex={original ? 0 : -1}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(':focus-visible')) controls.current.goTo(row);
                    }}
                  />
                </div>
              );
            })}
          </li>
        ))}
      </ul>
      {/* A quiet map of where you are in the list; the links above stay the real controls. */}
      <ol className="depth-rail" aria-hidden="true">
        {projects.map((project, k) => (
          <li
            key={project.slug}
            ref={(node) => {
              rail.current[k] = node;
            }}
          >
            <button type="button" tabIndex={-1} onClick={() => controls.current.goTo(Math.floor(k / columns))}>
              {project.name}
            </button>
          </li>
        ))}
      </ol>
      <p className="depth-hint" aria-hidden="true">
        Scroll or drag to explore
      </p>
    </div>
  );
}
