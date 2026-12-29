import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { play } from '../lib/sound';
import { ORBIT } from './ui';

/*
 * A small working model of the retrieval path. The products are made up, but the
 * search is real: it filters by city and measures the distance to every star.
 */
interface Star { name: string; city: string; x: number; y: number; copy?: boolean }

const STARS: Star[] = [
  { name: 'Alfama food walk', city: 'Lisbon', x: 168, y: 150 },
  { name: 'Alfama food walk, second listing', city: 'Lisbon', x: 184, y: 128, copy: true },
  { name: 'Pastel de nata baking class', city: 'Lisbon', x: 252, y: 226 },
  { name: 'Market tasting with a local chef', city: 'Lisbon', x: 128, y: 246 },
  { name: 'Trastevere street food', city: 'Rome', x: 222, y: 138 },
  { name: 'Pasta making evening', city: 'Rome', x: 98, y: 178 },
  { name: 'Montmartre cheese and wine', city: 'Paris', x: 200, y: 262 },
  { name: 'Croissant workshop', city: 'Paris', x: 290, y: 172 },

  { name: 'Gladiator school for families', city: 'Rome', x: 420, y: 330 },
  { name: 'Gladiator school, second listing', city: 'Rome', x: 402, y: 350, copy: true },
  { name: 'Gelato workshop for children', city: 'Rome', x: 350, y: 292 },
  { name: 'Colosseum treasure hunt', city: 'Rome', x: 468, y: 392 },
  { name: 'Oceanarium visit', city: 'Lisbon', x: 446, y: 288 },
  { name: 'Tram ride for families', city: 'Lisbon', x: 342, y: 378 },
  { name: 'Puppet theatre afternoon', city: 'Paris', x: 508, y: 338 },
  { name: 'Science museum entry', city: 'Paris', x: 382, y: 414 },

  { name: 'Courtyard hotel, Le Marais', city: 'Paris', x: 640, y: 132 },
  { name: 'Courtyard hotel, second listing', city: 'Paris', x: 660, y: 116, copy: true },
  { name: 'Garden rooms, Saint-Germain', city: 'Paris', x: 582, y: 176 },
  { name: 'Small hotel by the Seine', city: 'Paris', x: 700, y: 190 },
  { name: 'Guesthouse near the Pantheon', city: 'Rome', x: 606, y: 108 },
  { name: 'Townhouse stay, Chiado', city: 'Lisbon', x: 664, y: 226 },
  { name: 'Riverside suites', city: 'Lisbon', x: 730, y: 128 },
  { name: 'Quiet rooms, Monti', city: 'Rome', x: 556, y: 232 },
];

const QUESTIONS = [
  { text: 'A food tour in Lisbon', city: 'Lisbon', x: 186, y: 190 },
  { text: 'Something kid-friendly in Rome', city: 'Rome', x: 408, y: 312 },
  { text: 'A quiet hotel in central Paris', city: 'Paris', x: 640, y: 170 },
];

const STAGES = [
  { name: 'Embed', note: 'The question becomes 1,536 numbers: a position in a space where similar meanings sit close together.' },
  { name: 'Filter', note: 'Everything outside the right city, or from a supplier that is not allowed, goes dark.' },
  { name: 'Search', note: 'Vector search finds the closest products by meaning, not by matching words.' },
  { name: 'Rank', note: 'Results are put in order and near-duplicates are dropped, so nobody sees the same tour twice.' },
  { name: 'Answer', note: 'Details are loaded from the database, and the assistant replies with products that really exist.' },
];
const LAST = STAGES.length - 1;

// The rest of the catalogue, as faint dust.
const DUST = Array.from({ length: 110 }, (_, i) => ({ x: (i * 137.5) % 800, y: (i * 89.3 + (i % 7) * 23) % 460, r: 0.5 + (i % 4) * 0.25 }));

/** Part of a mission briefing: shows how a question finds real products. */
export default function SearchDemo() {
  const map = useRef<HTMLDivElement>(null);
  const seen = useInView(map, { once: true, amount: 0.4 });
  const calm = useReducedMotion();
  const [pick, setPick] = useState(0);
  const [stage, setStage] = useState(-1);
  const [auto, setAuto] = useState(true);

  const q = QUESTIONS[pick];
  const { near, best } = useMemo(() => {
    const far = (s: Star) => Math.hypot(s.x - q.x, s.y - q.y);
    const near = STARS.filter((s) => s.city === q.city).sort((a, b) => far(a) - far(b)).slice(0, 4);
    return { near, best: near.filter((s) => !s.copy) };
  }, [q]);

  useEffect(() => {
    if (!seen || !auto || stage >= LAST) return;
    if (calm) { setStage(LAST); return; }
    const t = setTimeout(() => {
      play('star', stage + 1);
      setStage(stage + 1);
    }, stage < 0 ? 350 : 1700);
    return () => clearTimeout(t);
  }, [seen, auto, stage, calm]);

  const ask = (n: number) => { setPick(n); setStage(calm ? LAST : -1); setAuto(true); };

  return (
    <section id="search-demo">
        <h4 className="text-xl font-semibold">Send it a question</h4>
        <p className="mt-2 max-w-[60ch] leading-relaxed text-muted">It searches by meaning, not by matching words, and finds the real product before the AI says anything.</p>
        <div role="group" aria-label="Questions" className="mt-5 flex flex-wrap gap-2">
          {QUESTIONS.map((x, n) => (
            <button
              key={x.text}
              aria-pressed={n === pick}
              onClick={() => ask(n)}
              className={`min-h-11 rounded-full px-4 text-sm font-medium transition-colors ${n === pick ? 'bg-[#ffd9b0] text-void' : 'bg-white/7 text-ink/80 hover:bg-white/13'}`}
            >
              “{x.text}”
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-5 md:grid-cols-[1.35fr_1fr] md:gap-8">
          <div ref={map} className="relative">
            <svg viewBox="0 0 800 460" className="block w-full overflow-visible" role="img" aria-label={`Star map of sample products. The three closest to “${q.text}” are ${best.map((s) => s.name).join(', ')}.`}>
              <defs>
                <radialGradient id="glow"><stop offset="0" stopColor="#ffd9b0" stopOpacity=".8" /><stop offset="1" stopColor="#ffd9b0" stopOpacity="0" /></radialGradient>
              </defs>
              {DUST.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#cfe0ff" opacity={0.3} />)}

              {stage >= 2 && near.map((s, i) => (
                <motion.line
                  key={`${pick}-${s.name}`} x1={q.x} y1={q.y} x2={s.x} y2={s.y} stroke="#ffd9b0" strokeWidth="1.6"
                  initial={{ pathLength: calm ? 1 : 0, opacity: 0.8 }}
                  animate={{ pathLength: 1, opacity: s.copy && stage >= 3 ? 0 : 0.8 }}
                  transition={{ duration: 0.7, delay: stage === 2 ? i * 0.12 : 0, ease: ORBIT }}
                />
              ))}

              {STARS.map((s) => {
                const kept = best.includes(s), dropped = s.copy && near.includes(s) && stage >= 3;
                const dim = dropped || (stage >= 1 && s.city !== q.city);
                const hot = kept && stage >= 2;
                return (
                  <g key={s.name} style={{ opacity: dim ? 0.13 : 1, transition: 'opacity .7s' }}>
                    <circle cx={s.x} cy={s.y} r={hot ? 20 : 11} fill="url(#halo-map)" style={{ transition: 'r .5s' }} />
                    <circle cx={s.x} cy={s.y} r={hot ? 5.5 : 3.4} fill="#fff" style={{ transition: 'r .5s' }} />
                    {kept && stage >= 3 && (
                      <text x={s.x + (s.x < q.x ? -13 : 13)} y={s.y + (s.y < q.y ? -8 : 22)} textAnchor={s.x < q.x ? 'end' : 'start'} fontSize="25" fill="#ffd9b0" style={{ fontFamily: 'var(--font-display)' }}>{best.indexOf(s) + 1}</text>
                    )}
                  </g>
                );
              })}
              <defs>
                <radialGradient id="halo-map"><stop offset="0" stopColor="#a9c6ff" stopOpacity=".6" /><stop offset="1" stopColor="#a9c6ff" stopOpacity="0" /></radialGradient>
              </defs>

              {/* The question lands as a star of its own. */}
              {stage >= 0 && (
                <motion.g key={pick} initial={calm ? false : { x: -40, y: 20, opacity: 0 }} animate={{ x: q.x, y: q.y, opacity: 1 }} transition={{ duration: calm ? 0 : 1.2, ease: ORBIT }}>
                  <circle r="30" fill="url(#glow)" />
                  <path d="M0-13 3-3 13 0 3 3 0 13-3 3-13 0-3-3Z" fill="#ffd9b0" />
                </motion.g>
              )}
            </svg>
            <p className="mt-1 text-sm text-muted">Sample products. The distances are measured for real.</p>
          </div>

          <div>
            <ol className="flex flex-wrap" aria-label="Stages">
              {STAGES.map((s, n) => (
                <li key={s.name}>
                  <button
                    onClick={() => { setAuto(false); play('star', n); setStage(n); }}
                    aria-current={n === stage ? 'step' : undefined}
                    className={`min-h-11 px-1.5 font-display text-lg tracking-wide transition-colors ${n === stage ? 'text-[#ffd9b0]' : n < stage ? 'text-ink/80' : 'text-ink/35 hover:text-ink/70'}`}
                  >
                    {n + 1} {s.name}
                  </button>
                </li>
              ))}
            </ol>
            <p className="mt-2 min-h-[6.6rem] px-1.5 leading-relaxed text-ink/80">{STAGES[Math.max(0, stage)].note}</p>

            <ol aria-label="Results" className="mt-2 min-h-[132px] px-1.5">
              {stage >= 3 && best.map((s, i) => (
                <motion.li
                  key={`${pick}-${s.name}`}
                  className="flex items-baseline gap-4 py-1.5"
                  initial={calm ? false : { opacity: 0, x: -10 }}
                  animate={{ opacity: stage >= 4 ? 1 : 0.55, x: 0 }}
                  transition={{ delay: i * 0.1, duration: 0.5, ease: ORBIT }}
                >
                  <span className="font-display text-2xl text-[#ffd9b0]">{i + 1}</span>
                  <span className="font-medium">{s.name}</span>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
    </section>
  );
}
