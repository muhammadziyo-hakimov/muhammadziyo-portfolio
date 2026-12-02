import { Link, NavLink } from 'react-router';
import { identity } from '../content';
import { bridge } from '../scene/bridge';
import { useSite } from '../state';
import { Wordmark } from './Brand';
import { Globe } from './Icons';

export function Header() {
  return (
    <header className="header">
      <Link to="/" className="header-brand" aria-label={`${identity.name}, home`}>
        <Wordmark />
      </Link>
      <nav className="header-nav" aria-label="Primary">
        <NavLink to="/" end>
          Index
        </NavLink>
        <NavLink to="/projects">Projects</NavLink>
        <NavLink to="/contact">Contact</NavLink>
      </nav>
    </header>
  );
}

function SoundButton() {
  const { sound, toggleSound } = useSite();
  const on = sound === 'on';
  return (
    <button
      type="button"
      className="sound"
      data-on={on || undefined}
      onClick={toggleSound}
      aria-pressed={on}
      aria-label={on ? 'Ambient sound is on. Mute it' : 'Ambient sound is off. Play a soft ambient loop'}
      title={on ? 'Mute sound' : 'Play sound'}
    >
      <span className="sound-bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}

export function Corners({ minimal }: { minimal: boolean }) {
  // The portal opens from wherever the globe sits.
  const aim = (element: HTMLElement) => {
    const box = element.getBoundingClientRect();
    const x = (box.left + box.width / 2) / window.innerWidth;
    const y = (box.top + box.height / 2) / window.innerHeight;
    bridge.setPortalOrigin(x, 1 - y);
    document.documentElement.style.setProperty('--portal-x', `${(x * 100).toFixed(2)}%`);
    document.documentElement.style.setProperty('--portal-y', `${(y * 100).toFixed(2)}%`);
  };
  return (
    <footer className="corners" data-minimal={minimal || undefined}>
      <SoundButton />
      {!minimal && (
        <>
          <NavLink
            to="/world"
            className="world-button"
            aria-label="World: sketches and experiments"
            title="World"
            ref={(node) => {
              if (node) aim(node);
            }}
            onClick={(event) => aim(event.currentTarget)}
          >
            <Globe />
          </NavLink>
          <p className="year">©{identity.year}</p>
        </>
      )}
    </footer>
  );
}
