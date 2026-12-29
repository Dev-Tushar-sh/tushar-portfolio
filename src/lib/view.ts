import { useSyncExternalStore } from 'react';
import { asset } from './scroll';

/*
 * The place the ship is orbiting. It picks the hero artwork, and sets
 * data-view on <html>, which src/index.css uses to change the accent colour.
 */
export const VIEWS = [
  { id: 'earth', name: 'Earth, first light', file: '' },
  { id: 'aurora', name: 'Aurora night', file: '-aurora' },
  { id: 'red', name: 'Red world', file: '-red' },
  { id: 'rings', name: 'Ringed giant', file: '-rings' },
  { id: 'blackhole', name: 'Event horizon', file: '-blackhole' },
] as const;

export const TALL = '(max-aspect-ratio: 4/5)';
export const wideArt = (v: number) => asset(`assets/hero${VIEWS[v].file}.webp`);
export const tallArt = (v: number) => asset(`assets/hero-mobile${VIEWS[v].file}.webp`);

const KEY = 'view';
const read = () => { try { return Math.max(0, VIEWS.findIndex((v) => v.id === localStorage.getItem(KEY))); } catch { return 0; } };

let current = read();
const listeners = new Set<() => void>();
const apply = () => { document.documentElement.dataset.view = VIEWS[current].id; };
apply();

export function setView(v: number) {
  current = v;
  apply();
  try { localStorage.setItem(KEY, VIEWS[v].id); } catch { /* private mode: just don't remember */ }
  listeners.forEach((l) => l());
}
export const useView = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => current);

/** Downloads and decodes a view, so the jump never shows a half-loaded picture. */
export function loadView(v: number) {
  const img = new Image();
  img.src = window.matchMedia(TALL).matches ? tallArt(v) : wideArt(v);
  return img.decode();
}
