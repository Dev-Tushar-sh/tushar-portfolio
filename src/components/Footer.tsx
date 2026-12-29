import { useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { Check, Copy } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import BlackHole from './BlackHole';
import Rocket from './Rocket';
import { play } from '../lib/sound';
import { GitHubIcon, LinkedInIcon } from './ui';

export default function Footer() {
  const ref = useRef<HTMLElement>(null);
  const timer = useRef<number>(undefined);
  const [toast, setToast] = useState('');
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  // A function, not a range: the range form gets stuck at 0 with native scroll timelines.
  const opacity = useTransform(() => Math.min(1, Math.max(0, (scrollYProgress.get() - 0.1) / 0.6)));

  const notify = (text: string) => {
    setToast(text);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(''), 2400);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      play('done');
      notify('Copied!');
    } catch {
      notify(`Copy is blocked here. Email ${PROFILE.email}`);
    }
  };

  const social = (name: string, url: string, icon: React.ReactNode) =>
    url ? (
      <a className="btn btn-glass" href={url} target="_blank" rel="noreferrer">{icon} {name}</a>
    ) : (
      <button className="btn btn-glass" onClick={() => notify(`${name} link coming soon`)}>{icon} {name}</button>
    );

  return (
    <footer id="contact" ref={ref} className="stage relative mt-24 scroll-mt-[-72px] flex h-[max(100svh,680px)] flex-col">
      <motion.div style={{ opacity }} className="absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,#000_26%,#000_86%,transparent)]">
        <BlackHole progress={scrollYProgress} />
      </motion.div>

      <div className="wrap pointer-events-none relative pt-24 text-center [&_.btn]:pointer-events-auto">
        <h2 className="mx-auto max-w-[16ch] font-display text-[clamp(3rem,min(7vw,11svh),6rem)] leading-[0.95] sm:max-w-none">Ready to build the next system?</h2>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button className="btn btn-solid" onClick={copy}>
            {toast === 'Copied!' ? <Check size={17} /> : <Copy size={17} />} {PROFILE.email}
          </button>
          {social('GitHub', PROFILE.github, <GitHubIcon />)}
          {social('LinkedIn', PROFILE.linkedin, <LinkedInIcon />)}
        </div>
      </div>

      <p className="wrap pointer-events-none relative mt-auto pb-7 text-center text-sm text-ink/70">
      © 2026 Tushar Sharma.
      </p>

      <Rocket progress={scrollYProgress} />

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-5">
        <AnimatePresence>
          {toast && (
            <motion.p
              className="rounded-full border border-white/20 bg-[#141823]/90 px-5 py-3 text-sm font-medium backdrop-blur-md"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
            >
              {toast}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </footer>
  );
}
