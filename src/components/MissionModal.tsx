import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { ExternalLink, Send, X } from 'lucide-react';
import type { Mission } from '../data/portfolioData';
import { lockScroll } from '../lib/scroll';
import SearchDemo from './SearchDemo';
import FlowDiagram from './FlowDiagram';
import { GitHubIcon, ORBIT } from './ui';

export default function MissionModal({ mission: m, onClose }: { mission: Mission; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const diagram = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);

  // On narrow screens the diagram scrolls sideways, so follow the request across it.
  useEffect(() => {
    if (!run) return;
    diagram.current?.scrollTo({ left: 0 });
    const t = setTimeout(() => diagram.current?.scrollTo({ left: 999, behavior: 'smooth' }), 1000);
    return () => clearTimeout(t);
  }, [run]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const root = document.getElementById('root')!;
    const unlock = lockScroll();
    root.inert = true;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const first = setTimeout(() => setRun((r) => r + 1), 700);
    return () => {
      clearTimeout(first);
      window.removeEventListener('keydown', onKey);
      root.inert = false;
      unlock();
      opener?.focus({ preventScroll: true });
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[60] grid place-items-center p-3 sm:p-8">
      <motion.div
        className="absolute inset-0 bg-black/75 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
        onClick={onClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="brief-title"
        className="relative w-full max-w-[920px] overflow-hidden rounded-2xl border border-white/14 bg-[#0b0d14] shadow-2xl shadow-black"
        initial={{ opacity: 0, y: 60, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.97, transition: { duration: 0.25 } }}
        transition={{ duration: 0.6, ease: ORBIT }}
      >
        <button ref={closeRef} onClick={onClose} aria-label="Close briefing" className="absolute right-4 top-4 z-10 grid size-11 place-items-center rounded-full bg-[#0b0d14]/85 transition-colors hover:bg-white/15">
          <X size={20} />
        </button>

        <div data-lenis-prevent className="max-h-[calc(100dvh-24px)] overflow-y-auto overscroll-contain sm:max-h-[calc(100dvh-64px)]">
          <header className="p-6 pr-20 sm:p-10 sm:pr-24" style={{ background: `linear-gradient(160deg, rgba(${m.tint}, 0.65), transparent 85%)` }}>
            <p className="font-mono text-sm" style={{ color: m.accent }}>{m.code} // {m.status}</p>
            <h3 id="brief-title" className="mt-2 font-display text-5xl leading-none sm:text-7xl">{m.title}</h3>
            <p className="mt-3 text-lg text-ink/80">{m.tagline}</p>
            {(m.role || m.period) && <p className="mt-1 text-ink/60">{[m.role, m.period].filter(Boolean).join(', ')}</p>}
            {m.facts && (
              <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-4">
                {m.facts.map(([value, label]) => (
                  <div key={label} className="flex max-w-[210px] flex-col-reverse justify-end">
                    <dt className="text-sm leading-snug text-ink/70">{label}</dt>
                    <dd className="font-display text-4xl leading-none" style={{ color: m.accent }}>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </header>

          <div className="space-y-10 p-6 sm:p-10 sm:pt-4">
            <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-xl font-semibold">How it fits together</h4>
                <button className="btn btn-glass min-h-11! px-4! text-sm" onClick={() => setRun((r) => r + 1)}>
                  <Send size={15} /> Send a request
                </button>
              </div>
              <div ref={diagram} className="no-scrollbar overflow-x-auto" tabIndex={0} role="group" aria-label="Architecture diagram">
                <div className="min-w-[560px]"><FlowDiagram mission={m} run={run} /></div>
              </div>
            </section>

            {m.searchDemo && <SearchDemo />}

            <div className="grid gap-10 md:grid-cols-2">
              <section>
                <h4 className="text-xl font-semibold">{m.company ? 'The problem' : 'What it is'}</h4>
                <p className="mt-3 leading-relaxed text-muted">{m.overview}</p>
              </section>
              <section>
                <h4 className="text-xl font-semibold">What I built</h4>
                <ul className="mt-3 space-y-3 leading-relaxed text-muted">
                  {m.architectureNotes.map((n) => (
                    <li key={n} className="border-l-2 pl-4" style={{ borderColor: m.accent }}>{n}</li>
                  ))}
                </ul>
              </section>
            </div>

            {m.decisions && (
              <section>
                <h4 className="text-xl font-semibold">Decisions that mattered</h4>
                <dl className="mt-4 grid gap-x-10 gap-y-6 sm:grid-cols-2">
                  {m.decisions.map((d) => (
                    <div key={d.title}>
                      <dt className="font-semibold" style={{ color: m.accent }}>{d.title}</dt>
                      <dd className="mt-1.5 leading-relaxed text-muted">{d.detail}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            <footer className="flex flex-wrap items-center justify-between gap-6 border-t border-white/10 pt-6">
              <ul className="flex flex-wrap gap-2" aria-label="Tech stack">
                {m.stack.map((s) => <li key={s} className="rounded-md bg-white/7 px-3 py-1.5 font-mono text-[0.8rem]">{s}</li>)}
              </ul>
              {(m.githubUrl || m.liveUrl) && (
                <div className="flex gap-3">
                  {m.githubUrl && <a className="btn btn-glass" href={m.githubUrl} target="_blank" rel="noreferrer"><GitHubIcon /> View code</a>}
                  {m.liveUrl && <a className="btn btn-solid" href={m.liveUrl} target="_blank" rel="noreferrer"><ExternalLink size={17} /> Open live</a>}
                </div>
              )}
            </footer>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
