/** Shared motion helpers. Every function is a no-op cost when nothing needs to move. */

export const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
export const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Timing = { duration?: number; delay?: number };

/**
 * Moves `element` so that its `region` starts where `from` was, then lets it settle
 * into place (the FLIP technique). `region` may be the element itself or a part of it.
 */
export function flyRegion(element: HTMLElement, region: Element, from: DOMRect, { duration = 760, delay = 0 }: Timing = {}) {
  const box = element.getBoundingClientRect();
  const part = region.getBoundingClientRect();
  if (!part.width || !part.height) return;
  const sx = from.width / part.width;
  const sy = from.height / part.height;
  const dx = from.left - box.left - sx * (part.left - box.left);
  const dy = from.top - box.top - sy * (part.top - box.top);
  return element.animate(
    [
      { transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
      { transformOrigin: '0 0', transform: 'none' },
    ],
    { duration, delay, easing: EASE_OUT, fill: 'backwards' },
  );
}

export const flyFrom = (element: HTMLElement, from: DOMRect, timing?: Timing) => flyRegion(element, element, from, timing);

/** Fades an element up into place. */
export function rise(element: Element | null, { delay = 0, duration = 640, distance = 16 } = {}) {
  return element?.animate(
    [
      { opacity: 0, transform: `translateY(${distance}px)` },
      { opacity: 1, transform: 'none' },
    ],
    { duration, delay, easing: EASE_OUT, fill: 'backwards' },
  );
}

let ghostLayer: HTMLElement | null = null;

/** Leaves a fading copy of an element that is about to be removed, so it never just blinks out. */
export function ghost(element: HTMLElement, { duration = 360 } = {}) {
  if (!ghostLayer?.isConnected) {
    ghostLayer = document.createElement('div');
    ghostLayer.className = 'ghosts';
    ghostLayer.setAttribute('aria-hidden', 'true');
    document.body.append(ghostLayer);
  }
  const rect = element.getBoundingClientRect();
  const copy = element.cloneNode(true) as HTMLElement;
  copy.removeAttribute('id');
  copy.inert = true;
  Object.assign(copy.style, {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    translate: 'none',
    transform: 'none',
    animation: 'none',
  });
  ghostLayer.append(copy);
  const remove = () => copy.remove();
  copy
    .animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.96)' }], { duration, easing: 'ease-out', fill: 'forwards' })
    .finished.then(remove, remove);
}
