import { useLayoutEffect, useRef } from 'react';
import Ship from './Ship';

const JOIN = 1.1, LAP = 3.2, LEAVE = 1.7; // shape of the path, not its timing
const TOTAL = LAP + LEAVE;
const FLIGHT = 4.2, EASE_IN = 0.6; // seconds: the whole flight, and how long it takes to reach its steady speed
const START = 0.35, SWEEP = Math.PI * 2 + START; // it joins the circle at the lower right, already rising

/** Where on the character's height the rocket arrives, so the footer rocket can line up with it. */
export const ARRIVE_AT = 0.86;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The last part of the rocket's trip home. It takes over from the footer rocket at the same spot on
 * screen and never turns back: up on the character's right, behind him, down on his left, past below
 * his feet, then up and away in a long S over his head. It sits just before the character in the scene, so without a z-index
 * it is hidden behind him.
 */
export default function FlyBy({ from, onPass, onDone }: { from: { x: number; y: number }; onPass: () => void; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const calls = useRef({ onPass, onDone });
  calls.current = { onPass, onDone };

  useLayoutEffect(() => {
    const el = ref.current!, scene = el.parentElement!, man = scene.querySelector<HTMLElement>('.character')!;
    // Screen position to position inside the scene, which is slightly scaled.
    const r = scene.getBoundingClientRect(), k = scene.offsetWidth / r.width;
    const x0 = (from.x - r.left) * k, y0 = (from.y - r.top) * k;
    const h = man.offsetHeight, cx = man.offsetLeft, top = man.offsetTop;
    const rx = h * 0.55, ry = h * 0.3, cy = top + h * 0.76;
    const tilt = h * 0.07; // the ring leans, so it reads as a swoop and not a flat circle
    const swing = Math.max(0, Math.min(rx * 0.4, scene.offsetWidth - cx - rx - 40)); // room to bend outwards on the way out

    const orbit = (t: number) => {
      const a = START - (t / LAP) * SWEEP;
      return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry - Math.cos(a) * tilt, depth: Math.sin(a) };
    };
    const place = (t: number) => {
      if (t > LAP) {
        const s = t - LAP, u = s / LEAVE; // the circle ends heading straight up: bend out, then sweep back over him
        return { x: cx + rx + swing * Math.sin(Math.PI * Math.min(u, 1)) ** 2 - rx * 1.5 * u ** 3.5, y: cy - tilt - ((ry * SWEEP) / LAP) * s - (cy + 160) * u ** 2.4, scale: 1, front: true };
      }
      const o = orbit(t), near = smooth(t / JOIN);
      return { x: mix(x0, o.x, near), y: mix(y0 - 40 * t, o.y, near), scale: 1 + 0.1 * Math.min(0, o.depth) * near, front: o.depth > 0 };
    };

    // Distance along the path, so it flies the circle and the way out at one steady speed.
    const N = 500, far = [0];
    for (let i = 1; i <= N; i++) {
      const a = place(((i - 1) / N) * TOTAL), b = place((i / N) * TOTAL);
      far.push(far[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
    }
    const eased = (s: number) => (s < EASE_IN ? 0.4 * s + (0.3 * s * s) / EASE_IN : s - 0.3 * EASE_IN);
    let i = 1;
    const along = (s: number) => {
      const d = far[N] * (eased(s) / eased(FLIGHT));
      while (i < N && far[i] < d) i++;
      return ((i - 1 + clamp((d - far[i - 1]) / (far[i] - far[i - 1]))) / N) * TOTAL;
    };

    let raf = 0, start = 0, angle = 0, passed = false;
    const fly = (now: number) => {
      start ||= now;
      const s = (now - start) / 1000;
      if (s >= FLIGHT) return calls.current.onDone();
      const t = along(s);
      const p = place(t), q = place(t + 0.05);
      // Point the nose along the path, turning the short way round.
      const want = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI + 90;
      angle += ((((want - angle) % 360) + 540) % 360 - 180) * 0.2;
      el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) rotate(${angle}deg) scale(${p.scale})`;
      el.style.zIndex = p.front ? '5' : 'auto';
      if (!passed && t > LAP * 0.42) {
        passed = true;
        calls.current.onPass();
      }
      raf = requestAnimationFrame(fly);
    };
    fly(performance.now()); // place it before the first paint, so the handover is seamless
    return () => cancelAnimationFrame(raf);
  }, [from]);

  return <div ref={ref} aria-hidden="true" className="flyby cruising pointer-events-none absolute left-0 top-0"><Ship power="cruise" /></div>;
}
