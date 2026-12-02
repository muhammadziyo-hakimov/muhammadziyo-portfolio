import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Route, Routes, useLocation, useNavigationType } from 'react-router';
import { Corners, Header } from './components/Chrome';
import { Cursor } from './components/Cursor';
import { Gate } from './components/Gate';
import { Menu } from './components/Menu';
import { SceneLayer } from './components/SceneLayer';
import { identity, projects } from './content';
import { CaseStudy } from './pages/CaseStudy';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { Projects } from './pages/Projects';
import { World } from './pages/World';
import { bridge, type SceneView } from './scene/bridge';
import { useSite } from './state';
import { announceRoute } from './lib/viewTransition';

type Place = { view: SceneView; name: 'home' | 'projects' | 'case' | 'world' | 'contact' | 'lost'; title: string };

function placeFor(pathname: string): Place {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return { view: 'home', name: 'home', title: `${identity.name}, backend programmer` };
  if (path === '/projects') return { view: 'projects', name: 'projects', title: `Selected projects, ${identity.name}` };
  if (path === '/world') return { view: 'world', name: 'world', title: `World, ${identity.name}` };
  if (path === '/contact') return { view: 'contact', name: 'contact', title: `Contact ${identity.name}` };
  const slug = /^\/projects\/([^/]+)$/.exec(path)?.[1];
  const project = projects.find((p) => p.slug === slug);
  if (project) return { view: 'projects', name: 'case', title: `${project.name}, ${identity.name}` };
  return { view: 'home', name: 'lost', title: `Page not found, ${identity.name}` };
}

const focusHeading = () =>
  document.querySelector<HTMLElement>('[data-page-heading]')?.focus({ preventScroll: true });

export function App() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const place = placeFor(location.pathname);
  const { entered, reducedMotion } = useSite();
  const [menuOpen, setMenuOpen] = useState(false);
  const firstPath = useRef(location.pathname);
  const previous = useRef({ path: location.pathname, name: place.name });
  const [travel, setTravel] = useState<{ path: string; from: Place['name'] | null }>({
    path: location.pathname,
    from: null,
  });

  // Decide how this page arrives before it paints.
  if (travel.path !== location.pathname) {
    setTravel({ path: location.pathname, from: placeFor(travel.path).name });
  }

  useLayoutEffect(() => {
    const before = previous.current;
    const moved = before.path !== location.pathname;
    // Direct URLs settle at once. A case study sits inside the gallery, so
    // moving between the two does not replay the dive.
    const withinGallery = place.name === 'case' || (before.name === 'case' && place.name === 'projects');
    bridge.setView(place.view, { immediate: !moved || withinGallery });
    bridge.setSuspended(place.name === 'case');
    previous.current = { path: location.pathname, name: place.name };
    announceRoute(location.pathname);
  }, [location.pathname, place.view, place.name]);

  useEffect(() => {
    document.title = place.title;
  }, [place.title]);

  // Back and Forward close the menu too.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.key]);

  useEffect(() => {
    if (location.pathname === firstPath.current && navigationType === 'POP' && location.key === 'default') return;
    firstPath.current = '';
    // The projects page restores its own scroll position.
    if (place.name !== 'projects') window.scrollTo(0, 0);
    const frame = requestAnimationFrame(focusHeading);
    return () => cancelAnimationFrame(frame);
  }, [location.pathname]);

  const afterGate = useCallback(() => {
    requestAnimationFrame(focusHeading);
  }, []);

  const blocked = menuOpen || !entered;

  return (
    <div
      className="app"
      data-page={place.name}
      data-from={travel.from ?? undefined}
      data-motion={reducedMotion ? 'reduced' : 'full'}
    >
      <a className="skip" href="#main" inert={blocked}>
        Skip to content
      </a>
      <SceneLayer view={place.view} covered={place.name === 'case'} />
      <div className="layer" inert={blocked}>
        <Header />
        <main id="main" tabIndex={-1} key={location.pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:slug" element={<CaseStudy />} />
            <Route path="/world" element={<World />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Corners minimal={place.name === 'case'} />
      </div>
      <div inert={!entered}>
        <Menu open={menuOpen} setOpen={setMenuOpen} />
      </div>
      <Gate onLeft={afterGate} />
      <Cursor />
    </div>
  );
}
