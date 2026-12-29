import { useCallback, useState, useSyncExternalStore } from 'react';
import { AnimatePresence } from 'framer-motion';
import MissionModal from './MissionModal';
import Saturn from './Saturn';
import { CURRENT_ROLE, MISSIONS, type Mission } from '../data/portfolioData';
import { play } from '../lib/sound';

const WIDE = window.matchMedia('(min-width: 1024px)');
const onWide = (tell: () => void) => { WIDE.addEventListener('change', tell); return () => WIDE.removeEventListener('change', tell); };

/** Current job. The product list fills itself from every mission marked with this company. */
export default function OnDuty() {
  const products = MISSIONS.filter((m) => m.company === CURRENT_ROLE.company);
  const wide = useSyncExternalStore(onWide, () => WIDE.matches);
  const [open, setOpen] = useState<Mission | null>(null);
  const close = useCallback(() => { play('back'); setOpen(null); }, []);
  return (
    <section id="on-duty" aria-labelledby="on-duty-title" className="relative overflow-x-clip pt-28 sm:pt-36">
      {wide && <Saturn className="left-[max(-21%,-302px)] bottom-[calc(-9%-90px)] w-[74%] max-w-[1066px]" />}
      <div className="wrap relative grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
        <div className="relative z-20 self-start">
          <p className="flex items-center gap-3 text-sm font-medium text-signal">
            <span aria-hidden="true" className="relative grid size-2 place-items-center">
              <span className="ping absolute size-2 rounded-full border border-signal" />
              <span className="size-2 rounded-full bg-signal" />
            </span>
            Currently on duty
          </p>
          <h3 id="on-duty-title" className="mt-3 font-display text-6xl leading-[0.92] sm:text-7xl">
            {CURRENT_ROLE.role} at {CURRENT_ROLE.company}
          </h3>
          {CURRENT_ROLE.period && <p className="mt-3 font-mono text-sm text-muted">{CURRENT_ROLE.period}</p>}
          <p className="mt-5 max-w-[44ch] text-lg leading-relaxed text-ink/75">{CURRENT_ROLE.summary}</p>
          <ul className="mt-7 flex flex-wrap gap-2.5" aria-label="Products I work on">
            {products.map((m) => (
              <li key={m.id}>
                <button aria-haspopup="dialog" onClick={() => { play('open'); setOpen(m); }} className="glass flex min-h-11 items-center rounded-lg px-4 font-medium transition-colors hover:bg-white/12">
                  {m.title}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Phones and tablets have no empty side to fill, so there Saturn gets a place of its own. */}
        {!wide && (
          <div className="relative -my-6 aspect-[2.95/1.9] sm:mx-auto sm:w-[86%]">
            <Saturn className="inset-x-[-9%] top-1/2 -translate-y-1/2" />
          </div>
        )}

        <dl className="divide-y divide-white/10 border-y border-white/10">
          {CURRENT_ROLE.impact.map((i) => (
            <div key={i.result} className="py-7">
              <dt className="font-display text-4xl leading-none sm:text-[2.75rem]">{i.result}</dt>
              <dd className="mt-3 max-w-[60ch] leading-relaxed text-muted">{i.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
      <AnimatePresence>{open && <MissionModal key={open.id} mission={open} onClose={close} />}</AnimatePresence>
    </section>
  );
}
