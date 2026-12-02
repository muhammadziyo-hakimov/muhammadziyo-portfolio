import { prefersReducedMotion } from './motion';

/**
 * Opening a project grows its cover into the case-study hero, using the browser's
 * View Transitions. Browsers without them, and reduced motion, navigate normally.
 */

let morphing = false;

/** True once, for the page that a cover morph lands on. */
export const consumeMorph = () => {
  const value = morphing;
  morphing = false;
  return value;
};

/** Called by the app after each route has been committed to the page. */
export const announceRoute = (pathname: string) =>
  document.dispatchEvent(new CustomEvent('routechange', { detail: pathname }));

export function navigateWithCover(
  event: React.MouseEvent<HTMLAnchorElement>,
  navigate: (to: string) => void,
  to: string,
  image: HTMLElement | null,
) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (typeof document.startViewTransition !== 'function' || prefersReducedMotion() || document.hidden) return;
  event.preventDefault();

  // Only the cover that was chosen may carry the shared name.
  document.querySelectorAll<HTMLElement>('[data-cover]').forEach((el) => el.style.setProperty('view-transition-name', 'none'));
  image?.style.setProperty('view-transition-name', 'project-cover');
  const root = document.documentElement;
  root.setAttribute('data-vt', '');

  const transition = document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const finish = () => {
          document.removeEventListener('routechange', onRoute);
          window.clearTimeout(timer);
          const cover = document.querySelector<HTMLImageElement>('.case-cover img');
          const decoded = cover?.decode().catch(() => undefined) ?? Promise.resolve();
          void Promise.race([decoded, new Promise((wait) => setTimeout(wait, 250))]).then(() => resolve());
        };
        const onRoute = (e: Event) => {
          if ((e as CustomEvent<string>).detail === to) finish();
        };
        const timer = window.setTimeout(finish, 900);
        document.addEventListener('routechange', onRoute);
        window.scrollTo(0, 0);
        morphing = true;
        navigate(to);
      }),
  );
  const done = () => {
    root.removeAttribute('data-vt');
    image?.style.removeProperty('view-transition-name');
    morphing = false;
  };
  transition.finished.then(done, done);
  transition.ready.catch(() => undefined);
  transition.updateCallbackDone.catch(() => undefined);
}
