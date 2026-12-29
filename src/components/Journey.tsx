import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { CHAPTERS } from '../data/portfolioData';
import { asset } from '../lib/scroll';
import Drift from './Drift';
import Planet from './Planet';
import { ORBIT, SectionHeading } from './ui';

const SECONDS_PER_CHAPTER = 6.5;
const THRUST = 6; // % of the path per radian of planet spin: a firm flick is about one chapter

// The flight path climbs from bottom left to top right. x and y are percentages.
const curve = (x: number) => 88 - 74 * Math.pow(x / 100, 1.7);
const PATH = 'M' + Array.from({ length: 51 }, (_, i) => `${i * 2} ${curve(i * 2).toFixed(2)}`).join(' L');
const GAP = 100 / CHAPTERS.length;
const stopX = (i: number) => GAP / 2 + i * GAP;

/** How far the planet has grown: 0 gas, 1 red desert, 2 oceans, 3 alive. Each change finishes as its chapter opens. */
const growth = (x: number) => {
  const g = Math.max(0, Math.min(CHAPTERS.length - 1, (x - stopX(0)) / GAP)), whole = Math.floor(g + 0.002);
  const t = Math.max(0, (g - whole - 0.15) / 0.85);
  return whole + t * t * (3 - 2 * t);
};

export default function Journey() {
  const section = useRef<HTMLElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const jump = useRef<AnimationPlaybackControls>(undefined);
  const visible = useInView(section, { amount: 0.35 });
  const calm = useReducedMotion();
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(!calm);
  const [reading, setReading] = useState(false); // pointer or keyboard focus is on the text or tabs
  const running = playing && visible && !reading;

  const push = useRef(0); // planet spin waiting to be turned into travel
  const rush = useMotionValue(1); // the marker swells with speed
  const x = useMotionValue(stopX(0));
  const left = useTransform(x, (v) => `${v}%`);
  const top = useTransform(x, (v) => `${curve(v)}%`);
  const travelled = useTransform(x, (v) => `inset(-30px ${100 - v}% -30px 0)`);
  const stage = useTransform(x, growth);
  const fade = useTransform(x, [0, 3, 97, 100], [0, 1, 1, 0]);

  // Autopilot: cruise along the path, open each chapter on arrival, then start over.
  // Spinning the planet adds thrust, forward or back, even while the autopilot is paused.
  useEffect(() => {
    if (!visible) return;
    let raf = 0, last = 0;
    const fly = (now: number) => {
      raf = requestAnimationFrame(fly);
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const spin = push.current * THRUST;
      push.current = 0;
      const thrust = Math.abs(spin) > 0.002 && !jump.current ? spin : 0;
      const speed = dt ? Math.min(1, Math.abs(thrust) / dt / 22) : 0;
      rush.set(rush.get() + (1 + speed * 0.7 - rush.get()) * Math.min(1, dt * 8));
      if (jump.current) return;
      const step = thrust + (running && thrust >= 0 ? (GAP / SECONDS_PER_CHAPTER) * dt : 0);
      if (!step) return;
      const v = Math.max(0, x.get() + step);
      x.set(v >= 100 ? 0 : v);
      setI(v >= 100 ? 0 : Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor((v - stopX(0)) / GAP + 0.002))));
    };
    raf = requestAnimationFrame(fly);
    return () => cancelAnimationFrame(raf);
  }, [visible, running, x, rush]);

  const pick = (n: number, focus = false) => {
    const next = (n + CHAPTERS.length) % CHAPTERS.length;
    setI(next);
    jump.current?.stop();
    const flight = animate(x, stopX(next), { type: 'spring', stiffness: 60, damping: 16 });
    jump.current = flight;
    flight.then(() => { if (jump.current === flight) jump.current = undefined; });
    if (focus) tabs.current[next]?.focus();
  };

  const hold = {
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === 'mouse' && setReading(true),
    onPointerLeave: () => setReading(false),
  };

  return (
    <section id="journey" ref={section} className="relative overflow-x-clip pt-32 sm:scroll-mt-[-110px] sm:pt-44 scroll-mt-[-60px]">
      <Drift src={asset('assets/nebula.webp')} travel={70} className="-right-[12%] top-[2%] w-[72%] max-w-none opacity-45 max-lg:hidden" />
      <div className="wrap relative">
        <SectionHeading label="Flight path" title="My journey" />

        <div role="tabpanel" id="chapter-panel" aria-labelledby={`chapter-${i}`} className="relative mt-6 grid items-center gap-4 lg:mt-0 lg:min-h-[400px] lg:grid-cols-[1fr_1.05fr]">
          {/* Every chapter shares one grid cell, so the page never jumps when they change. */}
          <div className="relative order-2 grid lg:order-1" {...hold}>
            {CHAPTERS.map((c, n) => (
              <motion.div
                key={c.code}
                className="[grid-area:1/1]"
                aria-hidden={n !== i}
                initial={false}
                animate={n === i ? { opacity: 1, x: 0, visibility: 'visible' } : { opacity: 0, x: n < i ? -30 : 30, transitionEnd: { visibility: 'hidden' } }}
                transition={{ duration: n === i ? 0.7 : 0.25, delay: n === i ? 0.2 : 0, ease: ORBIT }}
              >
                <p className="font-mono text-sm text-muted">{c.code}{c.period && ` // ${c.period}`}</p>
                <h3 className="mt-2 font-display text-5xl leading-none sm:text-6xl">{c.title}</h3>
                <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-ink/75">{c.summary}</p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {c.skills.map((s) => <li key={s} className="glass rounded-md px-3 py-1.5 font-mono text-[0.8rem]">{s}</li>)}
                </ul>
              </motion.div>
            ))}
          </div>

          <div data-no-meteor className="relative order-1 mx-auto aspect-square w-[min(74vw,330px)] lg:order-2 lg:-mb-6 lg:-mt-48 lg:w-full lg:max-w-[580px]">
            {/* Where the layout stacks, the nebula stays behind the planet. */}
            <Drift src={asset('assets/nebula.webp')} travel={24} className="left-1/2 top-1/2 w-[215%] -translate-1/2 opacity-50 lg:hidden" />
            <Planet index={i} stage={stage} push={push} />
          </div>
        </div>

        <div className="relative mt-4" {...hold}>
          <div className="relative h-24 sm:h-36" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none">
              <path d={PATH} stroke="#fff" strokeOpacity=".18" strokeWidth="1.5" strokeDasharray="3 7" vectorEffect="non-scaling-stroke" />
            </svg>
            <motion.svg style={{ clipPath: travelled, opacity: fade }} viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none">
              <path d={PATH} stroke="#ffd9b0" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </motion.svg>
            {CHAPTERS.map((c, n) => (
              <span key={c.code} className={`absolute size-2.5 -translate-1/2 rounded-full transition-colors duration-500 ${n <= i ? 'bg-[#ffd9b0]' : 'bg-[#4b5262]'}`} style={{ left: `${stopX(n)}%`, top: `${curve(stopX(n))}%` }} />
            ))}
            <motion.span style={{ left, top, scale: rush, opacity: fade, x: '-50%', y: '-50%' }} className="absolute size-5 rounded-full border-2 border-white bg-signal shadow-[0_0_26px_6px_rgb(255_170_120/0.55)]" />
          </div>

          <div
            role="tablist"
            aria-label="Career chapters"
            className="grid grid-cols-4"
            onFocus={(e) => e.target.matches(':focus-visible') && setReading(true)}
            onBlur={() => setReading(false)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') pick(i + 1, true);
              if (e.key === 'ArrowLeft') pick(i - 1, true);
            }}
          >
            {CHAPTERS.map((c, n) => (
              <button
                key={c.code}
                ref={(el) => { tabs.current[n] = el; }}
                role="tab"
                id={`chapter-${n}`}
                aria-selected={n === i}
                aria-controls="chapter-panel"
                tabIndex={n === i ? 0 : -1}
                onClick={() => pick(n)}
                className={`min-h-14 rounded-lg px-1 text-sm font-medium transition-colors sm:text-base ${n === i ? 'text-ink' : 'text-muted hover:text-ink'}`}
              >
                {c.era}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-6">
        <button onClick={() => setPlaying(!playing)} className="flex min-h-11 items-center gap-2.5 text-sm text-muted transition-colors hover:text-ink">
          {playing ? <Pause size={16} /> : <Play size={16} />} {playing ? 'Pause autopilot' : 'Resume autopilot'}
        </button>
        <p className="text-sm text-muted">Spin the planet to travel faster</p>
        </div>
      </div>
    </section>
  );
}
