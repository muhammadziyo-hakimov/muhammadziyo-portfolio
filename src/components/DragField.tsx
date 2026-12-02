import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Experiment } from '../content';
import { bridge } from '../scene/bridge';
import { useSite } from '../state';

const wrap = (value: number, size: number, from: number) => ((((value - from) % size) + size) % size) + from;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const noise = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

type Grid = { cellW: number; cellH: number; cols: number; rows: number };

function measure(): Grid {
  const narrow = window.innerWidth < 760;
  const cellW = narrow ? 232 : Math.max(400, Math.round(window.innerWidth / 3.1));
  const cellH = narrow ? 246 : Math.max(350, Math.round(cellW * 0.82));
  // Always larger than the screen by two cells, so tiles wrap out of sight.
  return {
    cellW,
    cellH,
    cols: Math.max(4, Math.ceil(window.innerWidth / cellW) + 2),
    rows: Math.max(4, Math.ceil(window.innerHeight / cellH) + 2),
  };
}

type Props = {
  items: Experiment[];
  onOpen: (index: number, from: DOMRect) => void;
  paused: boolean;
  /** Pieces float in when the room is entered, not when they fly in from the list. */
  entrance: boolean;
};

/** An endless, draggable plane of work that drifts slowly by itself. Pointer only; the list view serves keyboards. */
export function DragField({ items, onOpen, paused, entrance: arriving }: Props) {
  const { reducedMotion } = useSite();
  const [grid, setGrid] = useState(measure);
  const [entrance] = useState(arriving);
  const field = useRef<HTMLDivElement>(null);
  const tiles = useRef<(HTMLDivElement | null)[]>([]);
  const offset = useRef<{ x: number; y: number } | null>(null);
  const open = useRef(onOpen);
  open.current = onOpen;
  const frozen = useRef(paused);
  frozen.current = paused;
  const wake = useRef(() => {});

  useEffect(() => {
    const resize = () => setGrid(measure());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useEffect(() => wake.current(), [paused]);

  // A layout effect, so the pieces are in place before anything measures them.
  useLayoutEffect(() => {
    const element = field.current!;
    const { cellW, cellH, cols, rows } = grid;
    // Start with one piece resting in the middle of the screen.
    offset.current ??= {
      x: window.innerWidth / 2 - cellW * 1.5,
      y: window.innerHeight / 2 - cellH * 1.5,
    };
    const at = offset.current;
    const driftX = reducedMotion ? 0 : -8;
    const driftY = reducedMotion ? 0 : -4.5;
    let vx = 0;
    let vy = 0;
    let frame = 0;
    let last = 0;
    let drag: {
      id: number;
      x: number;
      y: number;
      startX: number;
      startY: number;
      started: number;
      time: number;
      moved: boolean;
      index: number;
      card: HTMLElement | null;
    } | null = null;

    const draw = () => {
      tiles.current.forEach((tile, i) => {
        if (!tile) return;
        const column = i % cols;
        const row = Math.floor(i / cols);
        const jitterX = (noise(i + 1) - 0.5) * cellW * 0.22;
        const jitterY = (noise(i + 41) - 0.5) * cellH * 0.2 + (column % 2) * cellH * 0.34;
        const x = wrap(column * cellW + at.x + jitterX, cols * cellW, -cellW);
        const y = wrap(row * cellH + at.y + jitterY, rows * cellH, -cellH);
        tile.style.transform = `translate3d(${(x + cellW / 2).toFixed(1)}px, ${(y + cellH / 2).toFixed(1)}px, 0)`;
      });
      const speed = Math.hypot(vx, vy);
      const strength = reducedMotion ? 0 : clamp((speed - 420) / 1700, 0, 1);
      element.style.setProperty('--echo-x', `${clamp(-vx * 0.028, -70, 70).toFixed(1)}px`);
      element.style.setProperty('--echo-y', `${clamp(-vy * 0.028, -70, 70).toFixed(1)}px`);
      element.style.setProperty('--echo', strength.toFixed(3));
      element.dataset.x = at.x.toFixed(0);
      element.dataset.y = at.y.toFixed(0);
      bridge.setWorldPan(at.x, at.y);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const drifting = !drag && !frozen.current && driftX !== 0;
      if (!drag) {
        at.x += (vx + (drifting ? driftX : 0)) * dt;
        at.y += (vy + (drifting ? driftY : 0)) * dt;
        const decay = Math.exp(-dt * 3);
        vx *= decay;
        vy *= decay;
      } else if (now - drag.time > 60) {
        vx *= 0.8;
        vy *= 0.8;
      }
      const moving = drag !== null || Math.hypot(vx, vy) > 6;
      if (!moving) vx = vy = 0;
      draw();
      frame = moving || drifting ? requestAnimationFrame(tick) : 0;
    };

    const run = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    wake.current = run;

    const down = (event: PointerEvent) => {
      if (event.button !== 0 || drag || frozen.current) return;
      element.setPointerCapture(event.pointerId);
      const card = (event.target as Element).closest<HTMLElement>('[data-index]');
      // Catching a moving field stops it without counting as a tap.
      const catching = Math.hypot(vx, vy) > 120;
      vx = vy = 0;
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        startX: event.clientX,
        startY: event.clientY,
        started: event.timeStamp,
        time: performance.now(),
        moved: false,
        index: card && !catching ? Number(card.dataset.index) : -1,
        card,
      };
      run();
    };

    const move = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 7) return;
        drag.moved = true;
        element.dataset.dragging = 'true';
      }
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      const now = performance.now();
      const dt = Math.max(8, now - drag.time) / 1000;
      at.x += dx;
      at.y += dy;
      if (!reducedMotion) {
        vx = vx * 0.35 + (dx / dt) * 0.65;
        vy = vy * 0.35 + (dy / dt) * 0.65;
      }
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.time = now;
    };

    const up = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const finished = drag;
      drag = null;
      delete element.dataset.dragging;
      if (performance.now() - finished.time > 110) vx = vy = 0;
      if (!finished.moved && event.type === 'pointerup' && event.timeStamp - finished.started < 700 && finished.index >= 0) {
        vx = vy = 0;
        const face = finished.card?.querySelector('.piece-face') ?? finished.card;
        open.current(finished.index, face!.getBoundingClientRect());
      }
      vx = clamp(vx, -3200, 3200);
      vy = clamp(vy, -3200, 3200);
      run();
    };

    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || frozen.current) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 32 : 1;
      at.x -= event.deltaX * unit;
      at.y -= event.deltaY * unit;
      draw();
    };

    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('wheel', wheel, { passive: false });
    draw();
    run();
    return () => {
      cancelAnimationFrame(frame);
      wake.current = () => {};
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('wheel', wheel);
    };
  }, [grid, reducedMotion]);

  return (
    <div className="field" ref={field} aria-hidden="true" data-cursor="Drag" data-entrance={entrance || undefined}>
      {Array.from({ length: grid.cols * grid.rows }, (_, i) => {
        const column = i % grid.cols;
        const row = Math.floor(i / grid.cols);
        const index = (row * 5 + column) % items.length;
        const item = items[index]!;
        const { src, width, height } = item.picture;
        const ratio = width / height;
        // Equal visual weight whatever the shape of the work.
        const area = grid.cellW * grid.cellH * (0.25 + noise(i + 7) * 0.12);
        const w = Math.min(grid.cellW * 0.76, Math.sqrt(area * ratio));
        return (
          <div
            key={i}
            className="piece"
            ref={(node) => {
              tiles.current[i] = node;
            }}
          >
            <div
              className="piece-card"
              data-index={index}
              data-frame={item.frame}
              data-cursor="Open"
              style={{ width: w, '--d': `${(noise(i + 3) * 0.7).toFixed(2)}s` } as React.CSSProperties}
            >
              <i className="piece-echo" style={{ backgroundImage: `url(${src})` }} />
              <i className="piece-echo piece-echo-far" style={{ backgroundImage: `url(${src})` }} />
              <span className="piece-face">
                <img src={src} width={width} height={height} alt="" draggable={false} />
                {item.frame === 'print' && <span className="piece-caption">{item.title}</span>}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
