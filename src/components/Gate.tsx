import { useEffect, useRef, useState } from 'react';
import { identity } from '../content';
import { useSite, type SoundChoice } from '../state';
import { Emblem } from './Brand';
import { ArrowDiagonal } from './Icons';

/** The entrance: a quiet blush room with one decision, sound or silence. */
export function Gate({ onLeft }: { onLeft: () => void }) {
  const { entered, enter, reducedMotion } = useSite();
  const [gone, setGone] = useState(entered);
  const dialog = useRef<HTMLDivElement>(null);
  const wasShown = useRef(!entered);

  useEffect(() => {
    // Focus the dialog itself: the first Tab then lands on Enter.
    if (!entered) dialog.current?.focus({ preventScroll: true });
  }, [entered]);

  useEffect(() => {
    if (!entered) return;
    if (wasShown.current) onLeft();
    const timer = window.setTimeout(() => setGone(true), reducedMotion ? 220 : 760);
    return () => window.clearTimeout(timer);
  }, [entered, reducedMotion, onLeft]);

  if (gone) return null;

  const choose = (choice: SoundChoice) => () => enter(choice);

  const trap = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab') return;
    const buttons = [...dialog.current!.querySelectorAll('button')];
    const first = buttons[0]!;
    const last = buttons[buttons.length - 1]!;
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="gate"
      data-leaving={entered || undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-name"
      aria-describedby="gate-intro"
      ref={dialog}
      tabIndex={-1}
      onKeyDown={trap}
      inert={entered}
    >
      <div className="gate-center">
        <Emblem />
        <p className="gate-name" id="gate-name">
          {identity.name}
        </p>
        <p className="gate-intro" id="gate-intro">
          {identity.introduction}
        </p>
        <button
          type="button"
          className="pill pill-light"
          onClick={choose('on')}
          aria-label="Enter with soft ambient sound"
          aria-describedby="gate-sound-note"
        >
          Enter <ArrowDiagonal />
        </button>
        <p className="gate-note" id="gate-sound-note">
          Enter plays a quiet ambient loop. You can mute it at any time.
        </p>
      </div>
      <button type="button" className="gate-silent" onClick={choose('off')} aria-label="Enter without audio: the site stays silent">
        Enter without audio
      </button>
    </div>
  );
}
