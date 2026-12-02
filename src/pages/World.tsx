import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DragField } from '../components/DragField';
import { Close } from '../components/Icons';
import { MotionCanvas } from '../components/MotionCanvas';
import { experiments, world, type Experiment } from '../content';
import { EASE_OUT, flyFrom, flyRegion, ghost, prefersReducedMotion, rise } from '../lib/motion';
import { useSite } from '../state';

type View = 'drag' | 'list';
type Opened = { index: number; from: DOMRect | null };

const onScreen = (r: DOMRect) =>
  r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;

/** For each piece of work, the copy floating nearest the middle of the screen. */
function cardsInView() {
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  const best = new Map<number, { card: HTMLElement; distance: number }>();
  document.querySelectorAll<HTMLElement>('.piece-card[data-index]').forEach((card) => {
    const r = card.getBoundingClientRect();
    if (!onScreen(r)) return;
    const index = Number(card.dataset.index);
    const distance = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy);
    const current = best.get(index);
    if (!current || distance < current.distance) best.set(index, { card, distance });
  });
  return new Map([...best].map(([index, { card }]) => [index, card]));
}

/** The pictures of the list items currently on screen. */
function listInView() {
  const found = new Map<number, HTMLElement>();
  document.querySelectorAll<HTMLElement>('.world-item[data-index]').forEach((item) => {
    const media = item.querySelector<HTMLElement>('.world-item-media');
    if (media && onScreen(media.getBoundingClientRect())) found.set(Number(item.dataset.index), media);
  });
  return found;
}

function Detail({ item, from, onClose }: { item: Experiment; from: DOMRect | null; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);
  const { src, alt, width, height } = item.picture;

  const dismiss = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    if (prefersReducedMotion()) {
      onClose();
      return;
    }
    sheet.current!.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(18px) scale(0.97)' }], {
      duration: 220,
      easing: 'cubic-bezier(0.4, 0, 1, 1)',
      fill: 'forwards',
    });
    backdrop.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished.then(
      onClose,
      onClose,
    );
  }, [onClose]);

  // The piece grows out of the spot it was picked from, then its words settle in.
  useLayoutEffect(() => {
    close.current?.focus({ preventScroll: true });
    if (prefersReducedMotion()) return;
    backdrop.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    if (from) flyRegion(sheet.current!, media.current!, from, { duration: 720 });
    else rise(sheet.current, { distance: 24, duration: 480 });
    sheet.current!.querySelectorAll('.piece-words > *').forEach((el, i) => rise(el, { delay: 260 + i * 70, distance: 10 }));
  }, [from]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss();
      // The close button is the only control, so focus stays on it.
      if (event.key === 'Tab') {
        event.preventDefault();
        close.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [dismiss]);

  return (
    <div className="piece-detail" ref={backdrop} onPointerDown={(e) => e.target === e.currentTarget && dismiss()}>
      <div className="piece-sheet" ref={sheet} role="dialog" aria-modal="true" aria-labelledby="piece-title">
        <div className="piece-view" ref={media} style={{ '--ratio': width / height } as React.CSSProperties}>
          {item.motion ? (
            <MotionCanvas id={item.motion} label={alt} ratio={width / height} />
          ) : (
            <img src={src} alt={alt} width={width} height={height} />
          )}
        </div>
        <div className="piece-words">
          <h2 id="piece-title">{item.title}</h2>
          <p className="piece-medium">{item.medium}</p>
          <p>{item.detail}</p>
        </div>
        <button type="button" className="piece-close" ref={close} onClick={dismiss} aria-label="Close this piece">
          <Close />
        </button>
      </div>
    </div>
  );
}

export function World() {
  const { reducedMotion } = useSite();
  const [view, setView] = useState<View>(reducedMotion ? 'list' : 'drag');
  const [opened, setOpened] = useState<Opened | null>(null);
  const opener = useRef<Element | null>(null);
  const flight = useRef<{ from: Map<number, DOMRect>; to: View } | null>(null);

  useEffect(() => {
    if (reducedMotion) setView('list');
  }, [reducedMotion]);

  const show = useCallback((index: number, from: DOMRect | null) => {
    opener.current = document.activeElement;
    setOpened({ index, from });
  }, []);

  const restore = useRef(false);
  const hide = useCallback(() => {
    restore.current = true;
    setOpened(null);
  }, []);

  // Focus goes back once the dialog is gone and the page is interactive again.
  useEffect(() => {
    if (opened || !restore.current) return;
    restore.current = false;
    (opener.current as HTMLElement | null)?.focus?.({ preventScroll: true });
  }, [opened]);

  // Switching views moves each piece from where it is to where it belongs.
  const toggle = () => {
    const next: View = view === 'drag' ? 'list' : 'drag';
    if (reducedMotion) {
      setView(next);
      return;
    }
    const from = new Map<number, DOMRect>();
    const sources = view === 'drag' ? cardsInView() : listInView();
    sources.forEach((el, index) => from.set(index, (el.querySelector('.piece-face') ?? el).getBoundingClientRect()));
    document.querySelectorAll<HTMLElement>(view === 'drag' ? '.piece-card' : '.world-item').forEach((el) => {
      if (onScreen(el.getBoundingClientRect())) ghost(el);
    });
    flight.current = { from, to: next };
    setView(next);
  };

  useLayoutEffect(() => {
    const trip = flight.current;
    if (!trip || trip.to !== view) return;
    flight.current = null;
    if (view === 'list') {
      document.querySelectorAll<HTMLElement>('.world-item').forEach((item, order) => {
        const media = item.querySelector<HTMLElement>('.world-item-media')!;
        const from = trip.from.get(Number(item.dataset.index));
        if (from && onScreen(media.getBoundingClientRect())) flyFrom(media, from, { duration: 900, delay: order * 22 });
        else rise(media, { delay: 220 + order * 50, distance: 40, duration: 800 });
        rise(item.querySelector('.world-item-words'), { delay: 360 + order * 45 });
      });
      return;
    }
    const targets = cardsInView();
    let order = 0;
    const popIn = (card: HTMLElement, delay: number) =>
      card.animate([{ opacity: 0, scale: '0.82' }, { opacity: 1, scale: '1' }], { duration: 800, delay, easing: EASE_OUT, fill: 'backwards' });
    targets.forEach((card, index) => {
      const from = trip.from.get(index);
      if (from) flyRegion(card, card.querySelector('.piece-face') ?? card, from, { duration: 950, delay: order * 24 });
      else popIn(card, 260 + order * 40);
      order += 1;
    });
    // Repeats of the same piece arrive a moment later.
    const chosen = new Set(targets.values());
    document.querySelectorAll<HTMLElement>('.piece-card').forEach((card) => {
      if (chosen.has(card) || !onScreen(card.getBoundingClientRect())) return;
      popIn(card, 380 + order * 30);
      order += 1;
    });
  }, [view]);

  return (
    <section className="page world" data-view={view} aria-labelledby="world-title">
      <div className="world-head" inert={opened !== null}>
        <h1 id="world-title" data-page-heading tabIndex={-1}>
          {world.title}
        </h1>
        <button type="button" className="world-toggle" onClick={toggle}>
          {view === 'drag' ? 'List view' : 'Drag view'}
        </button>
        <p className="world-note">
          <span>{world.note}</span>
        </p>
      </div>

      {view === 'drag' ? (
        <>
          <DragField items={experiments} onOpen={show} paused={opened !== null} entrance={flight.current?.to !== 'drag'} />
          <p className="world-hint">Drag to wander. Tap a piece to read about it.</p>
        </>
      ) : (
        <ul className="world-list" inert={opened !== null}>
          {experiments.map((item, index) => (
            <li key={item.id} className="world-item" data-index={index}>
              <button
                type="button"
                className="world-item-media"
                data-cursor="Open"
                onClick={(event) => show(index, event.currentTarget.getBoundingClientRect())}
                aria-label={`View ${item.title} larger`}
              >
                <img
                  src={item.picture.src}
                  width={item.picture.width}
                  height={item.picture.height}
                  alt={item.picture.alt}
                  loading="lazy"
                />
              </button>
              <div className="world-item-words">
                <h2>{item.title}</h2>
                <p className="piece-medium">{item.medium}</p>
                <p>{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {opened && <Detail key={opened.index} item={experiments[opened.index]!} from={opened.from} onClose={hide} />}
    </section>
  );
}
