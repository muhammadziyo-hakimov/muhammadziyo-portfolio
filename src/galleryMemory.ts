import { storage } from './state';

/** What the project list looked like when the visitor left it. */
type Memory = { filter: string; position: number; scrollY: number };

const KEY = 'mh.gallery';
const initial: Memory = { filter: 'All', position: 0, scrollY: 0 };
let current: Memory | null = null;

export function galleryMemory(): Memory {
  if (!current) {
    try {
      current = { ...initial, ...(JSON.parse(storage.get(KEY) ?? '{}') as Partial<Memory>) };
    } catch {
      current = { ...initial };
    }
  }
  return current;
}

export function rememberGallery(change: Partial<Memory>) {
  current = { ...galleryMemory(), ...change };
  storage.set(KEY, JSON.stringify(current));
}
