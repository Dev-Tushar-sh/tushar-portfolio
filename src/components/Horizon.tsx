import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { play } from '../lib/sound';
import { loadView, setView, TALL, tallArt, useView, VIEWS, wideArt } from '../lib/view';
import { ORBIT } from './ui';

const JUMP = 1500; // ms

/** The painted view. While jumping, the next one fades in on top; the deck is identical in all of them, so it seems to stay put. */
export function HorizonArt({ next, onArrive }: { next: number | null; onArrive: () => void }) {
  const view = useView();
  const layers = next === null ? [view] : [view, next];
  return layers.map((v) => (
    <picture key={v} className={v === next ? 'arriving' : ''} onAnimationEnd={v === next ? onArrive : undefined}>
      <source media={TALL} srcSet={tallArt(v)} />
      <img className="plate" src={wideArt(v)} alt="" />
    </picture>
  ));
}

/** Stars stretch into lines for a moment. */
export function Jump() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!, c = el.getContext('2d')!;
    const w = (el.width = el.clientWidth), h = (el.height = el.clientHeight);
    const cx = w * 0.66, cy = h * 0.6, far = Math.hypot(w, h) * 0.75;
    const stars = Array.from({ length: 240 }, () => ({ a: Math.random() * Math.PI * 2, d: 0.06 + Math.random() * 0.8, s: 0.4 + Math.random() }));
    const start = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const t = Math.min(1, (now - start) / JUMP), push = Math.sin(t * Math.PI) ** 2, gone = t * t * (3 - 2 * t);
      c.clearRect(0, 0, w, h);
      c.lineCap = 'round';
      for (const { a, d, s } of stars) {
        const from = far * d * (0.6 + gone * 0.8), len = far * 0.34 * push * s * d;
        const x = Math.cos(a), y = Math.sin(a);
        c.strokeStyle = `rgb(205 224 255 / ${0.7 * push * Math.min(1, d * 2)})`;
        c.lineWidth = 0.6 + s * 0.8;
        c.beginPath();
        c.moveTo(cx + x * from, cy + y * from);
        c.lineTo(cx + x * (from + len), cy + y * (from + len));
        c.stroke();
      }
      if (t < 1) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="above-earth pointer-events-none absolute inset-0 size-full" />;
}

/** Light on the painted display, traced from the artwork so it always sits exactly on the screen. */
const Light = ({ box, screen, className }: { box: [number, number]; screen: [number, number][]; className: string }) => {
  const cx = screen.reduce((n, p) => n + p[0], 0) / 4, cy = screen.reduce((n, p) => n + p[1], 0) / 4, id = `light-${box[0]}`;
  return (
    <svg viewBox={`0 0 ${box[0]} ${box[1]}`} className={className}>
      <defs><radialGradient id={id}><stop offset="0" stopColor="#8fd0ff" stopOpacity=".6" /><stop offset="1" stopColor="#8fd0ff" stopOpacity="0" /></radialGradient></defs>
      <ellipse cx={cx} cy={cy} rx="62" ry="44" fill={`url(#${id})`} />
      <polygon points={screen.join(' ')} fill="#7cc6ff" fillOpacity=".5" stroke="#d3ecff" strokeOpacity=".9" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
};

/** The control screen on the deck. Each press travels to the next view. */
export function Console({ busy, onJump }: { busy: boolean; onJump: (next: number) => void }) {
  const view = useView(), next = (view + 1) % VIEWS.length;
  const calm = useReducedMotion();
  const [used, setUsed] = useState(false);
  const [near, setNear] = useState(false);
  const [arrived, setArrived] = useState(false);
  const loading = useRef(false);
  const was = useRef(view);

  // Name the place for a moment after arriving.
  useEffect(() => {
    if (was.current === view) return;
    was.current = view;
    setArrived(true);
    const t = setTimeout(() => setArrived(false), 2600);
    return () => clearTimeout(t);
  }, [view]);

  const go = async () => {
    if (busy || loading.current) return;
    loading.current = true;
    setUsed(true);
    try {
      await loadView(next);
      if (calm) setView(next);
      else { play('jump'); onJump(next); }
    } catch { /* the picture could not load, so stay here */ }
    loading.current = false;
  };

  const label = busy ? null : arrived ? VIEWS[view].name : near ? `Go to: ${VIEWS[next].name}` : used ? null : 'Change the view';
  return (
    <>
    <button
      className="console"
      aria-label={`Change the view. Next: ${VIEWS[next].name}`}
      onClick={go}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setNear(true); void loadView(next).catch(() => {}); }}
      onPointerLeave={() => setNear(false)}
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && setNear(true)}
      onBlur={() => setNear(false)}
    >
      <AnimatePresence mode="wait">
        {label && (
          <motion.span
            key={label}
            aria-hidden="true"
            className="console-label absolute bottom-[calc(100%+4px)] left-0 whitespace-nowrap rounded-md border border-white/15 bg-void/80 px-2.5 py-1.5 text-xs font-medium backdrop-blur-sm"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.4, ease: ORBIT }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
      <span className="sr-only" aria-live="polite">{arrived ? `Now at ${VIEWS[view].name}` : ''}</span>
    </button>
    <div aria-hidden="true" className={`screen-light ${busy ? 'busy' : ''}`}>
      <Light className="wide" box={[2400, 1200]} screen={[[2130, 871], [2178, 871], [2184, 891], [2136, 891]]} />
      <Light className="tall" box={[1080, 1800]} screen={[[808, 1451], [854, 1451], [862, 1470], [812, 1470]]} />
    </div>
    </>
  );
}
