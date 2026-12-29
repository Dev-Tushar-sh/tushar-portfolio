import { motion } from 'framer-motion';

export const ORBIT = [0.22, 1, 0.36, 1] as const;

export function SectionHeading({ label, title, children }: { label: string; title: string; children?: React.ReactNode }) {
  return (
    <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.6 }}>
      <p className="text-sm font-medium tracking-wide text-signal">{label}</p>
      <h2 className="mt-2 overflow-hidden font-display text-[clamp(3.4rem,8vw,7rem)] leading-[0.92]">
        <motion.span
          className="block pt-[0.06em]"
          variants={{ off: { y: '100%' }, on: { y: 0 } }}
          transition={{ duration: 0.9, ease: ORBIT }}
        >
          {title}
        </motion.span>
      </h2>
      {children && <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-muted">{children}</p>}
    </motion.div>
  );
}

/** Pill group with one shared highlight that slides to the active option. */
export function Pills<T extends string>({ id, label, options, value, onChange }: {
  id: string;
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {options.map((o) => (
        <button
          key={o}
          aria-pressed={o === value}
          onClick={() => onChange(o)}
          className={`relative min-h-11 shrink-0 rounded-full px-4 text-sm font-medium transition-colors ${o === value ? 'text-void' : 'text-muted hover:text-ink'}`}
        >
          {o === value && (
            <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-white" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />
          )}
          <span className="relative">{o}</span>
        </button>
      ))}
    </div>
  );
}

export const GitHubIcon = () => (
  <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.05.78 2.12v3.14c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
  </svg>
);

export const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05a3.74 3.74 0 0 1 3.37-1.85c3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
  </svg>
);
