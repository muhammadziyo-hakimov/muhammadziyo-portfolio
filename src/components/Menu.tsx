import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { contact, identity } from '../content';
import { Wordmark } from './Brand';

const LINKS = [
  { to: '/', label: 'Index', still: 'home' },
  { to: '/projects', label: 'Projects', still: 'projects' },
  { to: '/world', label: 'World', still: 'world' },
  { to: '/contact', label: 'Contact', still: 'contact' },
];

type Props = { open: boolean; setOpen: (open: boolean) => void };

/** The two-dot button and the overlay it opens. The button lives inside the dialog. */
export function Menu({ open, setOpen }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const [hovered, setHovered] = useState<string | null>(null);
  const current = (to: string) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`));
  // A glimpse of each room appears beside its name.
  const shown = hovered ?? LINKS.find((link) => current(link.to))?.to ?? '/';

  const close = () => {
    setOpen(false);
    // Focus returns to the opener once the rest of the page is interactive again.
    requestAnimationFrame(() => toggle.current?.focus());
  };

  useEffect(() => {
    if (!open) {
      setHovered(null);
      return;
    }
    document.documentElement.classList.add('menu-open');
    return () => document.documentElement.classList.remove('menu-open');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = [...root.current!.querySelectorAll<HTMLElement>('a[href], button')];
      const index = items.indexOf(document.activeElement as HTMLElement);
      const next = event.shiftKey ? index - 1 : index + 1;
      if (index === -1 || next < 0 || next >= items.length) {
        event.preventDefault();
        items[event.shiftKey ? items.length - 1 : 0]!.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className="menu"
      data-open={open || undefined}
      ref={root}
      {...(open ? { role: 'dialog', 'aria-modal': true, 'aria-label': 'Menu' } : {})}
    >
      <button
        type="button"
        className="menu-toggle"
        ref={toggle}
        aria-expanded={open}
        aria-controls="menu-panel"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <i aria-hidden="true" />
        <i aria-hidden="true" />
      </button>
      <div className="menu-panel" id="menu-panel" inert={!open}>
        <p className="menu-brand" aria-label={identity.name}>
          <Wordmark />
        </p>
        <div className="menu-preview" aria-hidden="true">
          {LINKS.map((link) => (
            <img
              key={link.to}
              src={`/stills/${link.still}-wide.webp`}
              alt=""
              decoding="async"
              loading="lazy"
              data-active={link.to === shown || undefined}
            />
          ))}
        </div>
        <nav aria-label="Menu" onPointerLeave={() => setHovered(null)}>
          <ol className="menu-links">
            {LINKS.map((link, index) => (
              <li key={link.to} style={{ '--i': index } as React.CSSProperties}>
                <Link
                  to={link.to}
                  aria-current={current(link.to) ? 'page' : undefined}
                  onPointerEnter={() => setHovered(link.to)}
                  onFocus={() => setHovered(link.to)}
                  onClick={() => {
                    if (pathname === link.to) close();
                    else setOpen(false);
                  }}
                >
                  <span className="menu-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  {link.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <div className="menu-foot">
          <div>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </div>
          <div className="menu-foot-end">
            {contact.phones.map((phone) => (
              <a key={phone.href} href={phone.href}>
                {phone.label}
              </a>
            ))}
            {contact.socials.map((social) => (
              <a key={social.href} href={social.href} target="_blank" rel="noreferrer">
                {social.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
