import Lenis from 'lenis';

let lenis: Lenis | null = null;

/** Smooth wheel scrolling. Skipped when the visitor prefers reduced motion. */
export function startSmoothScroll() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.11 });
  return () => {
    lenis?.destroy();
    lenis = null;
  };
}

/** Glide to the top of the page over the given seconds. */
export function flyToTop(duration: number) {
  if (lenis) lenis.scrollTo(0, { duration, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), force: true });
  else window.scrollTo(0, 0);
}

/** Freeze the page behind a dialog or menu. Returns the undo. */
export function lockScroll() {
  lenis?.stop();
  document.documentElement.classList.add('locked');
  return () => {
    document.documentElement.classList.remove('locked');
    lenis?.start();
  };
}

export const asset = (path: string) => import.meta.env.BASE_URL + path;
