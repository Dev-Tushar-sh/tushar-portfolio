import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { Download, Play } from 'lucide-react';
import { HERO_TAGS, PROFILE } from '../data/portfolioData';
import { asset } from '../lib/scroll';
import { setView } from '../lib/view';
import { Console, HorizonArt, Jump } from './Horizon';
import FlyBy from './FlyBy';
import Sky from './Sky';
import { play } from '../lib/sound';
import { ORBIT } from './ui';

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, delay, ease: ORBIT },
});

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const timer = useRef<number>(undefined);
  const [waving, setWaving] = useState(false);
  const turned = useRef(false); // no turning animation until he has turned once
  if (waving) turned.current = true;
  const [met, setMet] = useState(false);
  const [line, setLine] = useState(PROFILE.greeting); // what he says
  const [next, setNext] = useState<number | null>(null); // the view we are jumping to

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const sceneY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  const textY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const textFade = useTransform(() => Math.max(0, 1 - scrollYProgress.get() / 0.65));

  // The scene leans a few pixels toward the pointer, like looking around from the deck.
  const px = useMotionValue(0), py = useMotionValue(0);
  const leanX = useSpring(px, { stiffness: 40, damping: 16 }), leanY = useSpring(py, { stiffness: 40, damping: 16 });

  const greet = (ms: number, line: string = PROFILE.greeting) => {
    setLine(line);
    clearTimeout(timer.current);
    setWaving(true);
    timer.current = window.setTimeout(() => setWaving(false), ms);
  };

  // The rocket from the end of the page arrives here and circles him.
  const [visitor, setVisitor] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const onHome = (e: Event) => setVisitor((e as CustomEvent<{ x: number; y: number }>).detail);
    window.addEventListener('rocket-home', onHome);
    return () => window.removeEventListener('rocket-home', onHome);
  }, []);

  // One wave shortly after arrival, so nobody misses it.
  useEffect(() => {
    timer.current = window.setTimeout(() => greet(3600), 1500);
    return () => clearTimeout(timer.current);
  }, []);

  return (
    <section id="home" ref={ref} className="stage hero-stage relative h-svh"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        px.set((e.clientX / window.innerWidth - 0.5) * -22);
        py.set((e.clientY / window.innerHeight - 0.5) * -14);
      }}
    >
      <motion.div className="absolute inset-0" style={{ y: sceneY }}>
        <motion.div
          className="absolute inset-0 origin-bottom-right"
          initial={{ opacity: 0, scale: 1.09 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 2.4, ease: ORBIT }}
        >
          <motion.div className="scene" style={{ x: leanX, y: leanY, scale: 1.025 }}>
            <HorizonArt next={next} onArrive={() => { setView(next!); setNext(null); }} />
            <div className="ring-shade" aria-hidden="true" />
            {next !== null && <Jump />}

            <Sky local className="above-earth" />

            <svg viewBox="0 0 2576 1288" className="pointer-events-none absolute inset-0 hidden size-full landscape:block motion-reduce:hidden" aria-hidden="true">
              <g className="satellite">
                <path d="M-70 0H0" stroke="url(#sat)" strokeWidth="3" strokeLinecap="round" />
                <circle r="4.5" fill="#fff" />
              </g>
              <defs><linearGradient id="sat" gradientUnits="userSpaceOnUse" x1="-70" x2="0"><stop stopColor="#cfe0ff" stopOpacity="0" /><stop offset="1" stopColor="#cfe0ff" /></linearGradient></defs>
            </svg>

            <ul className="hidden lg:landscape:block" aria-label="Core skills">
              {HERO_TAGS.map((t, i) => (
                <li
                  key={t.label}
                  className={`hero-tag absolute ${t.wide ? 'hidden [@media(min-aspect-ratio:8/5)_and_(min-width:1280px)]:block' : ''}`}
                  style={{ left: `${t.path[0][0]}%`, top: `${t.path[0][1]}%`, '--x1': t.path[1][0] - t.path[0][0], '--y1': t.path[1][1] - t.path[0][1], '--x2': t.path[2][0] - t.path[0][0], '--y2': t.path[2][1] - t.path[0][1], animationDuration: `${11 + i * 2.5}s` } as React.CSSProperties}
                >
                  <motion.span
                    className={`flex w-max items-center gap-2.5 ${t.flip ? 'flex-row-reverse' : ''}`}
                    style={{ x: t.flip ? 'calc(-100% + 4px)' : -4, y: '-50%' }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1.3 + i * 0.15, duration: 1.2 }}
                  >
                    <span className="size-2 rounded-full bg-[#cfe0ff] shadow-[0_0_12px_3px_rgb(160_195_255/0.55)]" />
                    <span className="rounded-md border border-white/12 bg-void/55 px-2.5 py-1.5 font-mono text-xs text-ink/80 backdrop-blur-sm">{t.label}</span>
                  </motion.span>
                </li>
              ))}
            </ul>

            {visitor && <FlyBy from={visitor} onPass={() => { play('hello'); greet(4200, PROFILE.rocketGreeting); }} onDone={() => setVisitor(null)} />}

            <button
              className="character"
              aria-label="Say hi to Tushar"
              onPointerEnter={(e) => {
                if (e.pointerType !== 'mouse') return;
                clearTimeout(timer.current);
                if (!waving) setLine(PROFILE.greeting);
                setWaving(true);
                setMet(true);
              }}
              onPointerLeave={(e) => e.pointerType === 'mouse' && setWaving(false)}
              onClick={() => {
                play('hello');
                setMet(true);
                greet(4000);
              }}
            >
              <span aria-hidden="true" className="absolute inset-x-[4%] bottom-[-1.5%] h-[7%] rounded-[50%] bg-black/60 blur-md" />
              <img src={asset('assets/char-back.webp')} alt="" className={waving ? 'off' : turned.current ? 'on turn' : 'on'} />
              <img src={asset('assets/char-wave.webp')} alt="" className={waving ? 'on turn' : turned.current ? 'off' : ''} />
              {!met && !waving && (
                <span aria-hidden="true" className="absolute left-[78%] top-[22%] grid size-3 place-items-center">
                  <span className="ping absolute size-3 rounded-full border border-white" />
                  <span className="size-1.5 rounded-full bg-white" />
                </span>
              )}
              <AnimatePresence>
                {waving && (
                  <motion.span
                    className="absolute bottom-[103%] left-1/2 whitespace-nowrap rounded-2xl rounded-br-sm border border-white/20 bg-[#141823]/80 px-4 py-2.5 text-[0.95rem] font-medium backdrop-blur-md"
                    initial={{ opacity: 0, y: 12, x: '-70%', scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, x: '-70%', scale: 1 }}
                    exit={{ opacity: 0, y: 6, x: '-70%', scale: 0.97 }}
                    transition={{ duration: 0.45, ease: ORBIT }}
                  >
                    {line}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
            <Console busy={next !== null} onJump={setNext} />
          </motion.div>
        </motion.div>
      </motion.div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-linear-to-t from-void to-transparent" />

      <motion.div style={{ y: textY, opacity: textFade }} className="hero-text pointer-events-none relative flex h-full flex-col pt-24 landscape:justify-center landscape:pb-24 landscape:pt-16">
        <div className="wrap *:pointer-events-auto">
          <motion.p {...rise(0.35)} className="text-sm font-semibold uppercase tracking-[0.14em] text-signal">
            {PROFILE.eyebrow}
          </motion.p>
          <h1 aria-label={PROFILE.name} className="mt-2 flex w-fit overflow-hidden font-display text-[clamp(7rem,min(35vw,21svh),9rem)] leading-[0.86] landscape:text-[clamp(7rem,min(14vw,31svh),16rem)]">
            {[...PROFILE.name].map((c, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                className="block pt-[0.05em]"
                initial={{ y: '105%' }}
                animate={{ y: 0 }}
                transition={{ duration: 1.15, delay: 0.45 + i * 0.06, ease: ORBIT }}
              >
                {c}
              </motion.span>
            ))}
          </h1>
          <motion.p {...rise(0.95)} className="hero-lead mt-3 text-[clamp(1.3rem,2.1vw,1.95rem)] font-semibold leading-tight tracking-[-0.01em]">
            {PROFILE.subtitle}
          </motion.p>
          <motion.p {...rise(1.05)} className="text-[clamp(1.05rem,1.6vw,1.45rem)] leading-snug text-signal">{PROFILE.strip}</motion.p>
          <motion.p {...rise(1.15)} className="hero-intro mt-4 max-w-[46ch] leading-relaxed text-ink/80 sm:text-lg">
            {PROFILE.intro}
          </motion.p>
          <motion.div {...rise(1.25)} className="hero-actions mt-6 flex w-fit flex-wrap gap-2 sm:gap-3">
            <a href="#missions" className="btn btn-solid max-sm:px-3.5 max-[385px]:px-2.5! max-[385px]:gap-2 max-sm:text-[0.9rem]"><Play size={17} fill="currentColor" /> Explore missions</a>
            <a href={asset(PROFILE.resume)} target="_blank" rel="noreferrer" className="btn btn-glass max-sm:px-3.5 max-[385px]:px-2.5! max-[385px]:gap-2 max-sm:text-[0.9rem]"><Download size={17} /> View resume</a>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
