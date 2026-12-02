import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DepthGallery } from '../components/DepthGallery';
import { ChevronDown } from '../components/Icons';
import { ProjectTile } from '../components/ProjectTile';
import { projects } from '../content';
import { galleryMemory, rememberGallery } from '../galleryMemory';
import { bridge } from '../scene/bridge';
import { useMediaQuery, useSite } from '../state';

const ALL = 'All';
const filters = [ALL, ...new Set(projects.flatMap((p) => p.disciplines))];
const matching = (filter: string) =>
  filter === ALL ? projects : projects.filter((p) => (p.disciplines as string[]).includes(filter));

export function Projects() {
  const { reducedMotion, scene } = useSite();
  const wide = useMediaQuery('(min-width: 760px)');
  // A short screen cannot hold a whole row under the heading.
  const roomy = useMediaQuery('(min-height: 560px)');
  const [filter, setFilter] = useState(() => {
    const saved = galleryMemory().filter;
    return filters.includes(saved) ? saved : ALL;
  });
  // The pill moves at once; the work swaps after the old set has stepped back.
  const [selected, setSelected] = useState(filter);
  const [leaving, setLeaving] = useState(false);
  // After the first swap, new sets surface without the arrival pause.
  const [swapped, setSwapped] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetButton = useRef<HTMLButtonElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const swap = useRef(0);
  const list = useMemo(() => matching(filter), [filter]);
  // The depth loop needs motion, graphics, height and enough projects to recycle.
  const depth = !reducedMotion && scene !== 'unavailable' && roomy && list.length >= 3;

  const choose = (next: string) => {
    if (sheetOpen) {
      setSheetOpen(false);
      sheetButton.current?.focus();
    }
    if (next === selected) return;
    setSelected(next);
    rememberGallery({ filter: next, position: 0, scrollY: 0 });
    bridge.setGalleryScroll(0);
    window.clearTimeout(swap.current);
    const apply = () => {
      window.scrollTo(0, 0);
      setLeaving(false);
      setSwapped(true);
      setFilter(next);
    };
    if (reducedMotion) apply();
    else {
      setLeaving(true);
      swap.current = window.setTimeout(apply, 260);
    }
  };

  useEffect(() => () => window.clearTimeout(swap.current), []);

  // The light thumb slides under whichever filter is active.
  useLayoutEffect(() => {
    const box = group.current;
    if (!box) return;
    const place = () => {
      const active = box.querySelector<HTMLElement>('button[aria-pressed="true"]');
      if (!active || !thumb.current) return;
      thumb.current.style.width = `${active.offsetWidth}px`;
      thumb.current.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    place();
    const ready = requestAnimationFrame(() => box.setAttribute('data-ready', ''));
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => {
      cancelAnimationFrame(ready);
      observer.disconnect();
    };
  }, [selected, wide]);

  // Natural scrolling: restore the saved place, then keep it up to date.
  useLayoutEffect(() => {
    if (depth) {
      window.scrollTo(0, 0);
      return;
    }
    window.scrollTo(0, galleryMemory().scrollY);
    const save = () => rememberGallery({ scrollY: window.scrollY });
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [depth, filter]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setSheetOpen(false);
      sheetButton.current?.focus();
    };
    const onPress = (event: PointerEvent) => {
      if (!(event.target as Element).closest('.filter-mobile')) setSheetOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPress);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPress);
    };
  }, [sheetOpen]);

  const options = filters.map((name) => (
    <button key={name} type="button" aria-pressed={name === selected} onClick={() => choose(name)}>
      {name}
      <sup>{matching(name).length}</sup>
    </button>
  ));

  return (
    <section
      className="page projects"
      data-layout={depth ? 'depth' : 'grid'}
      data-leaving={leaving || undefined}
      style={swapped ? ({ '--enter': '0s' } as React.CSSProperties) : undefined}
      aria-labelledby="projects-title"
    >
      <div className="projects-head">
        <h1 id="projects-title" data-page-heading tabIndex={-1}>
          Selected Projects
        </h1>
        {wide ? (
          <div className="filters" role="group" aria-label="Filter projects by discipline" ref={group}>
            <span className="filter-thumb" ref={thumb} aria-hidden="true" />
            {options}
          </div>
        ) : (
          <div className="filter-mobile">
            <button
              type="button"
              className="pill pill-light"
              ref={sheetButton}
              aria-expanded={sheetOpen}
              aria-controls="filter-sheet"
              onClick={() => setSheetOpen(!sheetOpen)}
            >
              {selected === ALL ? 'Filter' : `Filter: ${selected}`} <ChevronDown />
            </button>
            {sheetOpen && (
              <div className="filter-sheet" id="filter-sheet" role="group" aria-label="Filter projects by discipline">
                {options}
              </div>
            )}
          </div>
        )}
        <p className="visually-hidden" aria-live="polite">
          Showing {matching(selected).length} of {projects.length} projects
        </p>
      </div>
      {depth ? (
        <DepthGallery key={`${filter}-${wide}`} projects={list} columns={wide ? 2 : 1} />
      ) : (
        <ul className="grid" data-count={list.length} key={filter}>
          {list.map((project, i) => (
            <li key={project.slug} style={{ '--n': i } as React.CSSProperties}>
              <ProjectTile project={project} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
