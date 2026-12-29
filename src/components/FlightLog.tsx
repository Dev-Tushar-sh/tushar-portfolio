import { Download, Play } from 'lucide-react';
import Asteroid from './Asteroid';
import { DOSSIER, MISSIONS, PROFILE, SKILL_CATEGORIES } from '../data/portfolioData';
import { asset } from '../lib/scroll';
import { SectionHeading } from './ui';

// Counted from the data file, so they stay true as you edit it.
const STATS = [
  [MISSIONS.length, 'missions'],
  [SKILL_CATEGORIES.reduce((n, c) => n + c.items.length, 0), 'skills'],
  [1, 'page'],
] as const;

export default function FlightLog() {
  const resume = asset(PROFILE.resume);
  return (
    <section id="flight-log" className="relative overflow-x-clip scroll-mt-[-60px] pt-32 sm:scroll-mt-[-110px] sm:pt-44">
      <Asteroid n={1} travel={70} float={11} className="right-[7%] top-[19%] hidden w-48 lg:block" />
      <Asteroid n={2} travel={30} float={14} className="right-[27%] top-[15%] hidden w-32 lg:block" />
      <Asteroid n={3} travel={110} float={8} className="right-[2.5%] top-[12%] hidden w-16 lg:block" />
      <div className="wrap relative">
        <SectionHeading label="The dossier" title="The full story" />
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.75fr_1fr] lg:gap-16">
          <div className="rounded-2xl border border-white/10 bg-surface p-6 sm:p-12">
            <div className="flex items-center gap-5 border-b border-white/10 pb-8">
              <img src={asset('assets/avatar.webp')} alt="" loading="lazy" className="size-16 rounded-full sm:size-20" />
              <div>
                <p className="font-display text-4xl leading-none sm:text-5xl">{PROFILE.fullName}</p>
                <p className="mt-1.5 text-muted">Backend engineer, RAG and MCP</p>
              </div>
            </div>
            <dl className="divide-y divide-white/10">
              {DOSSIER.map((d) => (
                <div key={d.heading} className="grid gap-2 py-6 last:pb-0 sm:grid-cols-[150px_1fr]">
                  <dt className="font-semibold">{d.heading}</dt>
                  {d.lines.map((l) => (
                    <dd key={l} className={`leading-relaxed sm:col-start-2 text-ink/80`}>{l}</dd>
                  ))}
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-col justify-center">
            <p className="font-display text-5xl leading-none sm:text-6xl">Every mission, on one page.</p>
            <div className="mt-8 flex flex-col gap-3">
              <a className="btn btn-solid" href={resume} target="_blank" rel="noreferrer"><Play size={17} fill="currentColor" /> View resume</a>
              <a className="btn btn-glass" href={resume} download="Tushar-Sharma-Resume.pdf"><Download size={17} /> Download resume</a>
            </div>
            <ul className="mt-10 grid grid-cols-3 divide-x divide-white/10">
              {STATS.map(([n, label]) => (
                <li key={label} className="px-4 first:pl-0">
                  <span className="block font-display text-4xl">{n}</span>
                  <span className="text-sm text-muted">{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
