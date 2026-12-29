import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MISSIONS, MISSION_CATEGORIES, type Mission, type MissionCategory } from '../data/portfolioData';
import { asset } from '../lib/scroll';
import { useSideScroll } from '../lib/useSideScroll';
import FlowDiagram from './FlowDiagram';
import MissionModal from './MissionModal';
import { play } from '../lib/sound';
import { ORBIT, Pills, SectionHeading } from './ui';

type Filter = 'All' | MissionCategory;

export default function Missions() {
  const ref = useRef<HTMLElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<Filter>('All');
  const [open, setOpen] = useState<Mission | null>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const shown = MISSIONS.filter((m) => filter === 'All' || m.category === filter);

  useSideScroll(row);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-7%', '7%']);
  const close = useCallback(() => { play('back'); setOpen(null); }, []);

  const measure = useCallback(() => {
    const el = row.current;
    if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    row.current?.scrollTo({ left: 0 });
    const t = setTimeout(measure, 500); // after the filter animation settles
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [filter, measure]);

  const slide = (dir: number) => row.current?.scrollBy({ left: dir * 420, behavior: 'smooth' });

  return (
    <section id="missions" ref={ref} className="relative">
      <div className="absolute inset-x-0 top-0 h-[420px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_18%,#000_72%,transparent)] lg:h-[max(100svh,760px)]">
        <motion.div className="bridge absolute inset-0" style={{ y }}>
          <img src={asset('assets/bridge.webp')} alt="" loading="lazy" className="size-full origin-right scale-[1.15] object-cover object-right" />
        </motion.div>
        <div className="absolute inset-0 bg-linear-to-r from-void/70 to-transparent to-60%" />
      </div>

      <div className="wrap relative flex min-h-[340px] flex-col justify-end pt-72 lg:min-h-[max(72svh,560px)] lg:pt-28">
        <SectionHeading label="Active missions" title="Missions">
          AI search, live platforms and SaaS products. Open one and send a request through it.
        </SectionHeading>
        <div className="mt-8 flex items-center justify-between gap-6">
          <div className="min-w-0">
            <Pills id="mission-pill" label="Filter missions" options={['All', ...MISSION_CATEGORIES] as const} value={filter} onChange={(v) => setFilter(v as Filter)} />
          </div>
          <div className="hidden gap-2 sm:flex">
            <button aria-label="Previous missions" disabled={edge.start} onClick={() => slide(-1)} className="glass grid size-11 place-items-center rounded-full transition-opacity disabled:opacity-30"><ChevronLeft size={20} /></button>
            <button aria-label="More missions" disabled={edge.end} onClick={() => slide(1)} className="glass grid size-11 place-items-center rounded-full transition-opacity disabled:opacity-30"><ChevronRight size={20} /></button>
          </div>
        </div>
      </div>

      <div ref={row} onScroll={measure} className="side-scroll no-scrollbar relative mt-2 overflow-x-auto [scroll-padding-inline:var(--gutter)]">
        <motion.ul layout className="flex w-max gap-2 px-(--gutter) py-5">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((m) => (
              <motion.li
                key={m.id}
                layout
                className="snap-start"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.5, ease: ORBIT }}
              >
                <Card mission={m} onOpen={() => { play('open'); setOpen(m); }} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      </div>

      <AnimatePresence>{open && <MissionModal key={open.id} mission={open} onClose={close} />}</AnimatePresence>
    </section>
  );
}

function Card({ mission: m, onOpen }: { mission: Mission; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
      }}
      aria-haspopup="dialog"
      className="mission-card group relative flex h-[340px] w-[min(82vw,430px)] flex-col rounded-2xl p-8 text-left"
      style={{ '--tint': m.tint.replaceAll(',', '') } as React.CSSProperties}
    >
      <span className="flex items-start justify-between gap-4">
        <span className="shrink-0 whitespace-nowrap rounded-full border border-white/15 bg-black/25 px-3 py-1 font-mono text-xs">{m.code} // {m.status}</span>
        <span className="w-44 opacity-50 transition-opacity duration-500 group-hover:opacity-100"><FlowDiagram mission={m} mini /></span>
      </span>
      <span className="mt-auto font-display text-[2.6rem] leading-none tracking-wide">{m.title}</span>
      <span className="mt-2 leading-relaxed text-ink/75">{m.summary}</span>
      <span className="mt-5 flex gap-x-4 gap-y-1 font-mono text-xs text-ink/75">
        {m.stack.slice(0, 4).map((s) => <span key={s}>{s}</span>)}
      </span>
    </button>
  );
}
