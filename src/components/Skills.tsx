import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { MISSIONS, SKILL_CATEGORIES } from '../data/portfolioData';
import { createGalaxy, project, SITES, type Camera, type Sun } from '../lib/galaxy';
import { play } from '../lib/sound';
import { ORBIT, SectionHeading } from './ui';

const plain = (s: string) => s.toLowerCase().replace(/\.js$/, '').replace('meta ', '').replace(/^websockets$/, 'socket.io');
const usedIn = (skill: string) => MISSIONS.filter((m) => m.stack.some((t) => plain(t) === plain(skill))).map((m) => m.title);
const sentence = (names: string[]) => (names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);
const USES = SKILL_CATEGORIES.map((c) => c.items.map((s) => usedIn(s).length));

const FARTHEST = Math.max(...SITES.map((p) => Math.hypot(p.x, p.z)));
const TRIP = 1.7; // seconds to fly in or out
const glide = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const nearest = (from: number, to: number) => from + ((((to - from) % 6.28319) + 9.42478) % 6.28319) - 3.14159;

/**
 * The skills as a galaxy. Each skill set is a glowing region in its arms, and each skill a sun that burns
 * bigger the more projects it powers. Drag to spin it, pick a region to fly in.
 */
export default function Skills() {
  const panel = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const regions = useRef<(HTMLButtonElement | null)[]>([]);
  const labels = useRef<Record<string, HTMLLIElement | null>>({}) /* by name: the old region's list leaves after the new one arrives */;
  const [active, setActive] = useState<number | null>(null);
  const [skill, setSkill] = useState<string | null>(null);
  const [seen, setSeen] = useState(false);
  const calm = useReducedMotion();
  const s = useRef({
    active: null as number | null, skill: null as string | null, hover: null as number | null, calm: false,
    az: 0.6, el: 0.6, spin: 0.03, tip: 0, drag: false, moved: 0, x: 0, y: 0, lx: 0, ly: 0, mx: 0, my: 0,
    trip: 1, from: null as Camera | null, cam: null as Camera | null, near: 0, pull: Array(6).fill(0) as number[], heat: Array(6).fill(0) as number[], time: 0,
  }).current;
  s.skill = skill;
  s.calm = !!calm;

  useEffect(() => {
    const el = canvas.current!, box = panel.current!;
    const galaxy = createGalaxy(el, box.clientWidth < 700);
    let w = 0, h = 0, raf = 0, last = 0;
    const size = () => {
      w = box.clientWidth;
      h = box.clientHeight;
      const k = Math.min(window.devicePixelRatio, w > 1600 ? 1.15 : 1.5);
      el.width = w * k;
      el.height = h * k;
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (s.calm && last && now - last < 100) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016, tall = w < 700, focal = h * 1.25;
      last = now;
      if (!s.calm) s.time += dt;
      const ease = (rate: number) => (s.calm ? 1 : 1 - Math.exp(-dt * rate));

      // The whole galaxy turns by itself and keeps the momentum of a drag. It waits while a name is pointed at.
      if (!s.drag) {
        const idle = s.calm || s.hover !== null || s.active !== null ? 0 : 0.03;
        s.spin += (idle - s.spin) * ease(1.6);
        s.tip += (0 - s.tip) * ease(0.8);
        if (s.active === null) s.az += s.spin * dt;
      }
      s.lx += (s.mx - s.lx) * ease(2.5);
      s.ly += (s.my - s.ly) * ease(2.5);
      const tablet = !tall && w < 1024, el = (tall ? 0.95 : tablet ? 0.8 : 0.56) + s.tip, middle = tall ? 0.45 : 0.46;
      // However far it is tipped, stay far enough back for the nearest region and its name to fit below, and the farthest above.
      const drop = focal * FARTHEST * Math.sin(el), depth = FARTHEST * Math.cos(el);
      const fits = Math.max(drop / (h * (1 - middle) - (w < 1024 ? 66 : 96)) + depth, drop / (h * middle - 24) - depth);
      const wide: Camera = { az: s.az, el, dist: Math.max(fits, focal / Math.min(w * (tall ? 0.62 : tablet ? 0.5 : 0.39), h * 0.6)), at: [0, 0, 0], focal, middle };
      let goal = wide;
      if (s.active !== null) {
        // Stop just outside the region, looking in past it to the galaxy's heart.
        const p = SITES[s.active];
        goal = { az: Math.atan2(p.x, p.z) + s.lx * 0.09, el: 0.36 - s.ly * 0.05, dist: 0.5, at: [p.x, 0.012, p.z], focal, middle: 0.45 };
      }
      let cam = goal;
      if (s.trip < 1 && s.from) {
        s.trip = s.calm ? 1 : Math.min(1, s.trip + dt / TRIP);
        const t = glide(s.trip), f = s.from;
        cam = {
          az: mix(f.az, nearest(f.az, goal.az), t), el: mix(f.el, goal.el, t), dist: Math.exp(mix(Math.log(f.dist), Math.log(goal.dist), t)),
          at: [0, 1, 2].map((i) => mix(f.at[i], goal.at[i], t)) as Camera['at'], focal, middle: mix(f.middle, goal.middle, t),
        };
      }
      s.cam = cam;
      s.near += ((s.active === null ? 0 : 1) - s.near) * ease(2.2);

      const suns: Sun[] = [], reach = { x: Math.min(w * 0.36, 480), y: h * (tall ? 0.27 : 0.27) };
      const heart = project([0, 0.01, 0], cam, w, h);
      if (heart.z > 0.05) suns.push({ x: heart.x, y: heart.y, size: Math.min(w, (0.5 * focal) / heart.z), rgb: [1, 0.74, 0.46], power: 0.62 * (1 - 0.8 * s.near), seed: -1 });
      SKILL_CATEGORIES.forEach((c, n) => {
        const p = project([SITES[n].x, 0.012, SITES[n].z], cam, w, h), mine = s.active === n;
        s.pull[n] += ((mine ? 1 : 0) - s.pull[n]) * ease(mine ? 2.6 : 5);
        s.heat[n] += ((s.hover === n && s.active === null ? 1 : 0) - s.heat[n]) * ease(6);
        const k = s.pull[n], shown = p.z > 0.12, spread = Math.min(90, (0.062 * focal) / p.z), far = 1 - s.near * (1 - k);
        if (shown) {
          c.stars.forEach(([sx, sy], i) => {
            const deep = ((i * 0.618) % 1) - 0.5, bob = s.calm ? 0 : Math.sin(s.time * 0.5 + i * 2.1) * 5 * k;
            const x = p.x + sx * mix(spread, reach.x, k) - s.lx * deep * 46 * k, y = p.y + sy * mix(spread * 0.6, reach.y, k) + s.ly * deep * 30 * k + bob;
            const uses = Math.min(9, USES[n][i]), chosen = mine && s.skill === c.items[i];
            const size = mix((9 + uses * 1.7) * (1 + s.heat[n] * 0.5), (tall ? 58 : 80) + uses * (tall ? 9 : 16), k) * (chosen ? 1.18 : 1);
            suns.push({ x, y, size, rgb: c.glow, power: (chosen ? 1.9 : 0.55 + 0.45 * Math.max(k, s.heat[n]) + uses * 0.02) * Math.max(0.15, far), seed: n * 1.7 + i * 0.37 });
            const li = mine ? labels.current[c.items[i]] : null;
            if (li) li.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          });
        }
        const b = regions.current[n];
        if (b) {
          const half = b.offsetWidth / 2 + 8;
          b.style.transform = `translate(${Math.max(half, Math.min(w - half, p.x)).toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -28px)`;
          b.style.zIndex = `${Math.round(100 - p.z * 20)}`;
        }
      });
      galaxy?.draw(cam, suns, s.heat, s.near, s.time, dt, w, h);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(box);
    const io = new IntersectionObserver((all) => {
      const near = all.at(-1)!.isIntersecting;
      cancelAnimationFrame(raf);
      last = 0;
      if (near) raf = requestAnimationFrame(frame);
    }, { rootMargin: '300px' });
    io.observe(box);
    const first = new IntersectionObserver((all) => { if (all.at(-1)!.isIntersecting) { setSeen(true); first.disconnect(); } }, { threshold: 0.25 });
    first.observe(box);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      first.disconnect();
    };
  }, [s]);

  const fly = (to: number | null) => {
    s.from = s.cam;
    s.trip = 0;
    if (to === null && s.cam) s.az = s.cam.az; // pull straight back out
    s.active = to;
    s.hover = null;
    s.spin = 0;
    setActive(to);
    setSkill(null);
  };
  const open = (n: number) => {
    const to = (n + SKILL_CATEGORIES.length) % SKILL_CATEGORIES.length;
    play('constellation', SKILL_CATEGORIES[to].items.length);
    fly(to);
    setTimeout(() => {
      back.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    }, 60);
  };
  const leave = () => {
    play('back');
    const from = active;
    fly(null);
    if (from !== null) setTimeout(() => regions.current[from]?.focus({ preventScroll: true }), 60);
  };

  const current = active === null ? null : SKILL_CATEGORIES[active];
  const projects = skill ? usedIn(skill) : [];

  return (
    <section id="skills" className="relative scroll-mt-[-60px] overflow-x-clip pt-32 sm:scroll-mt-[-110px] sm:pt-44">
      <div className={`wrap pointer-events-none relative z-10 transition-opacity duration-500 ${active === null ? '' : 'lg:opacity-0'}`}>
        <SectionHeading label="Systems bay" title="Skill universe">
          One galaxy, six regions. The bigger a star burns, the more of my projects it powers.
        </SectionHeading>
      </div>

      <div
        ref={panel}
        data-no-meteor
        className={`relative mt-4 h-[640px] w-full touch-pan-y select-none overflow-hidden lg:-mt-40 lg:h-[clamp(600px,88svh,900px)] ${active === null ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onPointerDown={(e) => {
          s.moved = 0;
          if (active !== null || (e.target as Element).closest('button')) return;
          s.drag = true;
          s.x = e.clientX;
          s.y = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          if (e.pointerType === 'mouse') {
            s.mx = ((e.clientX - r.left) / r.width) * 2 - 1;
            s.my = ((e.clientY - r.top) / r.height) * 2 - 1;
          }
          if (!s.drag) return;
          const dx = e.clientX - s.x, dy = e.clientY - s.y, turn = (-dx / r.width) * 3.4;
          s.x = e.clientX;
          s.y = e.clientY;
          s.moved += Math.abs(dx) + Math.abs(dy);
          s.az += turn;
          s.spin = mix(s.spin, Math.max(-2.5, Math.min(2.5, turn * 60)), 0.35);
          if (e.pointerType === 'mouse') s.tip = Math.max(-0.16, Math.min(0.75, s.tip + dy * 0.003));
        }}
        onPointerUp={() => { s.drag = false; }}
        onPointerCancel={() => { s.drag = false; }}
        onKeyDown={(e) => e.key === 'Escape' && active !== null && leave()}
        onClick={(e) => active !== null && !(e.target as Element).closest('button') && leave()}
      >
        <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />

        {/* The whole galaxy: one name per region */}
        {SKILL_CATEGORIES.map((c, n) => (
          <button
            key={c.name}
            ref={(el) => { regions.current[n] = el; }}
            onClick={() => open(n)}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') { s.hover = n; play('star', n); } }}
            onPointerLeave={() => { s.hover = null; }}
            onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) s.hover = n; }}
            onBlur={() => { s.hover = null; }}
            inert={active !== null}
            aria-label={`${c.name}, ${c.items.length} skills`}
            style={{ '--glow': c.glow.map((v) => Math.round(v * 255)).join(' '), transitionDelay: active === null && seen ? `${0.5 + n * 0.07}s` : '0s' } as React.CSSProperties}
            className={`region will-change-transform absolute left-0 top-0 w-max px-5 pb-3 pt-[48px] sm:pt-[62px] text-center transition-opacity duration-700 ${active === null && seen ? 'opacity-100' : 'opacity-0'}`}
          >
            <span className="name block font-display text-2xl leading-none tracking-wide sm:text-[2rem]">{c.name}</span>
            <span className="readable mt-1.5 block text-sm leading-snug text-ink/90 max-lg:hidden [@media(max-height:760px)]:hidden">{c.items.slice(0, 2).join(', ')} and {c.items.length - 2} more</span>
          </button>
        ))}

        {/* Inside a region: one name per sun */}
        <AnimatePresence>
          {current && (
            <motion.ul key={current.name} aria-label={current.name} className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.2 } }}>
              {current.items.map((item, k) => {
                const uses = USES[active!][k];
                const label = 'absolute left-0 top-0 flex w-max max-w-[124px] -translate-x-1/2 -translate-y-[26px] flex-col items-center px-3 pb-2 pt-[46px] sm:-translate-y-[30px] sm:pt-[62px] text-center text-sm font-semibold leading-tight [text-shadow:0_0_8px_#05060a,0_0_3px_#05060a,0_0_16px_#05060a] sm:max-w-[200px] sm:text-lg';
                return (
                  <li key={item} ref={(el) => { labels.current[item] = el; }} className="absolute left-0 top-0">
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: calm ? 0 : 1.15 + k * 0.06, duration: 0.5, ease: ORBIT }}>
                      {uses ? (
                        <button
                          onPointerEnter={(e) => {
                            if (e.pointerType !== 'mouse') return;
                            play('star', k);
                            setSkill(item);
                          }}
                          onFocus={() => setSkill(item)}
                          onClick={() => {
                            play('star', k);
                            setSkill(item);
                          }}
                          className={`${label} rounded-xl transition-colors ${skill === item ? 'text-[#ffd9b0]' : ''}`}
                        >
                          <span className="readable">{item}</span>
                        </button>
                      ) : (
                        <span className={label}><span className="readable">{item}</span></span>
                      )}
                    </motion.div>
                  </li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {current && (
            <motion.div
              className="wrap absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pb-2"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 0.8, duration: 0.5 } }}
              exit={{ opacity: 0 }}
            >
              <div aria-live="polite">
                <p className="font-display text-4xl leading-none sm:text-5xl">{current.name}</p>
                <p className="mt-1.5 min-h-12 max-w-[60ch] text-ink/80 sm:min-h-6">
                  {skill ? `${skill}: used in ${sentence(projects)}.` : 'Pick a star to see where I used it.'}
                </p>
              </div>
              <div className="flex gap-2.5">
                <button ref={back} onClick={leave} className="btn btn-glass max-sm:px-4"><ArrowLeft size={17} /> Back to the galaxy</button>
                <button onClick={() => open(active! + 1)} className="btn btn-glass max-sm:px-4">Next <ArrowRight size={17} /></button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
