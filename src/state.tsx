import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ambient } from './audio/ambient';

export type SoundChoice = 'on' | 'off';
export type SceneStatus = 'loading' | 'ready' | 'unavailable';

type Site = {
  entered: boolean;
  /** Records the entrance choice. Must run inside a click handler so audio may start. */
  enter: (choice: SoundChoice) => void;
  sound: SoundChoice;
  toggleSound: () => void;
  reducedMotion: boolean;
  scene: SceneStatus;
  setScene: (status: SceneStatus) => void;
};

const SOUND_KEY = 'mh.sound';

export const storage = {
  get(key: string): string | null {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      /* Private mode: the choice then lasts until reload. */
    }
  },
};

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

const SiteContext = createContext<Site | null>(null);

export function SiteProvider({ children }: { children: ReactNode }) {
  const [stored] = useState(() => storage.get(SOUND_KEY) as SoundChoice | null);
  // The entrance only greets a first visit to the home page. Deep links open at once.
  const [entered, setEntered] = useState(() => stored !== null || window.location.pathname !== '/');
  const [sound, setSound] = useState<SoundChoice>(stored ?? 'off');
  const [scene, setScene] = useState<SceneStatus>('loading');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const enter = useCallback((choice: SoundChoice) => {
    storage.set(SOUND_KEY, choice);
    setSound(choice);
    setEntered(true);
    ambient.setEnabled(choice === 'on');
  }, []);

  // Audio starts directly in the click handler, which browsers require.
  const toggleSound = useCallback(() => {
    const next: SoundChoice = sound === 'on' ? 'off' : 'on';
    storage.set(SOUND_KEY, next);
    ambient.setEnabled(next === 'on');
    setSound(next);
  }, [sound]);

  // After a reload with sound remembered as on, browsers hold audio until the next gesture.
  useEffect(() => {
    if (stored !== 'on') return;
    const resume = () => {
      if (storage.get(SOUND_KEY) === 'on') ambient.setEnabled(true);
      cleanup();
    };
    const cleanup = () => {
      window.removeEventListener('pointerup', resume);
      window.removeEventListener('keydown', resume);
    };
    window.addEventListener('pointerup', resume);
    window.addEventListener('keydown', resume);
    return cleanup;
  }, [stored]);

  const value = useMemo(
    () => ({ entered, enter, sound, toggleSound, reducedMotion, scene, setScene }),
    [entered, enter, sound, toggleSound, reducedMotion, scene],
  );
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): Site {
  const site = useContext(SiteContext);
  if (!site) throw new Error('useSite must be used inside SiteProvider');
  return site;
}
