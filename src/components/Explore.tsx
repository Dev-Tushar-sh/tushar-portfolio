import { asset } from '../lib/scroll';

const STOPS = [
  { id: 'missions', title: 'Missions', note: 'What I have built', img: 'bridge.webp', box: 'w-[78%] melt', cls: 'object-cover object-right scale-[1.7] origin-[92%_45%]' },
  { id: 'journey', title: 'Journey', note: 'How I got here', img: 'planet-4.webp', box: 'aspect-square', cls: 'object-contain' },
  { id: 'skills', title: 'Skills', note: 'What I work with', img: 'nebula.webp', box: 'w-[95%] melt', cls: 'object-cover' },
  { id: 'flight-log', title: 'Flight Log', note: 'The one-page version', img: 'avatar.webp', box: 'aspect-square melt', cls: 'object-contain' },
  { id: 'contact', title: 'Contact', note: 'Start something', img: 'blackhole.webp', box: 'w-[85%] melt', cls: 'object-cover object-[50%_80%] scale-150 origin-[50%_75%]' },
];

/** The row that peeks over the bottom of the hero. */
export default function Explore() {
  return (
    <section aria-labelledby="explore" className="relative z-10 -mt-24 pb-10">
      <h2 id="explore" className="wrap text-lg font-semibold">Continue exploring</h2>
      <div className="no-scrollbar snap-x overflow-x-auto">
        <div className="wrap grid w-max grid-cols-[repeat(5,230px)] gap-3 pt-4 lg:w-full lg:grid-cols-5">
          {STOPS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="group relative aspect-video snap-center rounded-xl">
              <span className={`absolute inset-y-0 right-0 overflow-hidden ${s.box}`}>
              <img src={asset(`assets/${s.img}`)} alt="" loading="lazy" className={`absolute inset-0 size-full opacity-75 transition-opacity duration-500 group-hover:opacity-100 ${s.cls}`} />
              {s.id === 'skills' && (
                <svg viewBox="0 0 160 90" className="absolute inset-0 size-full opacity-80 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true">
                  <path d="M66 16 88 30 106 24 128 40 150 32M128 40 122 66 98 60 106 24" fill="none" stroke="#bcd3ff" strokeOpacity=".45" strokeWidth=".7" />
                  {[[66, 16], [88, 30], [106, 24], [128, 40], [150, 32], [122, 66], [98, 60]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.9" fill="#fff" />)}
                </svg>
              )}
              </span>
              <span className="absolute inset-x-4 bottom-3 transition-transform duration-500 ease-orbit group-hover:-translate-y-1 [text-shadow:0_0_14px_#05060a,0_0_4px_#05060a]">
                <span className="block font-display text-2xl leading-tight tracking-wide">{s.title}</span>
                <span className="block text-sm text-ink/70">{s.note}</span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
