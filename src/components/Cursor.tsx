import { useEffect, useRef } from 'react';
import { useMediaQuery, useSite } from '../state';

/**
 * A soft label that follows the mouse over things you can open or drag
 * (any element with `data-cursor`). Mouse only; touch and keyboards never see it.
 */
export function Cursor() {
  const fine = useMediaQuery('(hover: hover) and (pointer: fine)');
  const { reducedMotion } = useSite();
  const node = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!fine) return;
    const element = node.current!;
    let x = -200;
    let y = -200;
    let tx = x;
    let ty = y;
    let frame = 0;
    const place = () => {
      element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    const follow = () => {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      place();
      frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.4 ? requestAnimationFrame(follow) : 0;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      tx = event.clientX;
      ty = event.clientY;
      const target = (event.target as Element | null)?.closest?.('[data-cursor]');
      const text = document.querySelector('[data-dragging]') ? 'Drag' : (target?.getAttribute('data-cursor') ?? '');
      if (text) label.current!.textContent = text;
      element.dataset.show = String(Boolean(text));
      if (reducedMotion || element.dataset.show !== 'true') {
        x = tx;
        y = ty;
        place();
      } else if (!frame) frame = requestAnimationFrame(follow);
    };
    const hide = () => (element.dataset.show = 'false');
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('routechange', hide);
    window.addEventListener('keydown', hide);
    window.addEventListener('pointerdown', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', hide);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      document.removeEventListener('routechange', hide);
      window.removeEventListener('keydown', hide);
      window.removeEventListener('pointerdown', move);
      document.documentElement.removeEventListener('pointerleave', hide);
    };
  }, [fine, reducedMotion]);

  if (!fine) return null;
  return (
    <div className="cursor" ref={node} aria-hidden="true" data-show="false">
      <span ref={label} />
    </div>
  );
}
