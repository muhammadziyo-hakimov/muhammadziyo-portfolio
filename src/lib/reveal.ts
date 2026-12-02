import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from './motion';

/**
 * Content below the fold waits out of sight and settles in as it is scrolled to.
 * Anything already on screen is simply shown. Each revealed element gets a `reveal` event.
 */
export function useReveal(root: RefObject<HTMLElement | null>, key: unknown) {
  useEffect(() => {
    const scope = root.current;
    if (!scope || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return;
    const waiting = [...scope.querySelectorAll<HTMLElement>('[data-reveal]')].filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight * 0.9,
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.removeAttribute('data-pending');
          el.dispatchEvent(new Event('reveal'));
          observer.unobserve(el);
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    for (const el of waiting) {
      el.setAttribute('data-pending', '');
      observer.observe(el);
    }
    return () => {
      observer.disconnect();
      for (const el of waiting) el.removeAttribute('data-pending');
    };
  }, [root, key]);
}

/** Draws a sketch stroke by stroke, then lets its words appear. */
export function drawSketch(svg: SVGSVGElement) {
  const strokes = [...svg.querySelectorAll<SVGGeometryElement>('g path, g circle, g rect, g ellipse')].filter(
    (el) => !el.hasAttribute('stroke-dasharray'),
  );
  strokes.forEach((el, i) => {
    let length = 0;
    try {
      length = el.getTotalLength();
    } catch {
      return;
    }
    if (!length) return;
    el.style.strokeDasharray = `${length} ${length}`;
    const clear = () => {
      el.style.strokeDasharray = '';
    };
    el.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], {
      duration: 380 + Math.min(length, 600) * 1.2,
      delay: 120 + i * 45,
      easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
      fill: 'backwards',
    }).finished.then(clear, clear);
  });
  svg.querySelectorAll('text').forEach((text, i) =>
    text.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 320 + i * 70, easing: 'ease-out', fill: 'backwards' }),
  );
}
