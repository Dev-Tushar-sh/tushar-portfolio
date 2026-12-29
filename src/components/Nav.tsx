import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Volume2, VolumeX, X } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import { asset, lockScroll } from '../lib/scroll';
import { play, useSound } from '../lib/sound';
import { ORBIT } from './ui';

const LINKS = [
  ['home', 'Home'],
  ['missions', 'Missions'],
  ['journey', 'Journey'],
  ['skills', 'Skills'],
  ['flight-log', 'Flight Log'],
] as const;

export default function Nav() {
  const [active, setActive] = useState('home');
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [sound, toggleSound] = useSound();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 30);
      const line = window.innerHeight * 0.4;
      let current = 'home';
      for (const [id] of LINKS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const unlock = lockScroll();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const wide = window.matchMedia('(min-width: 1024px)');
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [open]);

  // The page is locked while the menu is open, so unlock before jumping.
  const go = (id: string) => {
    setOpen(false);
    play('tick');
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-500 ${
        open ? 'border-white/8 bg-void/95 backdrop-blur-lg' : scrolled ? 'border-white/8 bg-void/75 backdrop-blur-lg' : 'border-transparent'
      }`}
    >
      <div className="wrap flex h-[72px] items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <a href="#home" className="flex items-center gap-3">
          <span className="font-display text-[1.7rem] leading-none tracking-wide whitespace-nowrap text-signal">{PROFILE.fullName}</span>
          <span className="hidden rounded-full border border-signal/35 px-2.5 py-1 text-xs font-medium text-signal sm:block lg:hidden xl:block">Backend</span>
        </a>

        <nav aria-label="Main" className="hidden gap-1 lg:flex">
          {LINKS.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active === id ? 'true' : undefined}
              onClick={() => play('tick')}
              className={`relative whitespace-nowrap px-2.5 py-3 text-[0.95rem] xl:px-4 transition-colors ${active === id ? 'text-ink' : 'text-muted hover:text-ink'}`}
            >
              {label}
              {active === id && (
                <motion.span layoutId="nav-dot" className="absolute inset-x-2.5 bottom-1.5 xl:inset-x-4 h-0.5 rounded bg-signal" transition={{ type: 'spring', stiffness: 350, damping: 32 }} />
              )}
            </a>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-3">
          <a href="#contact" className="glass hidden min-h-11 items-center whitespace-nowrap rounded-full px-5 text-sm font-semibold transition-colors hover:bg-white/12 sm:flex">
            Let's build
          </a>
          <button
            aria-label="Sound"
            aria-pressed={sound}
            title={sound ? 'Turn sound off' : 'Turn sound on'}
            onClick={toggleSound}
            className={`grid size-11 place-items-center rounded-full transition-colors hover:bg-white/10 ${sound ? 'text-[#ffd9b0]' : 'text-muted hover:text-ink'}`}
          >
            {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          <img src={asset('assets/avatar.webp')} alt="" width="40" height="40" className="size-10 rounded-full border border-white/20" />
          <button className="grid size-11 place-items-center lg:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            className="wrap overflow-hidden lg:hidden"
            initial={{ height: 0 }}
            animate={{ height: 'calc(100dvh - 73px)' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.5, ease: ORBIT }}
          >
            <div className="flex flex-col py-6">
              {[...LINKS, ['contact', "Let's build"] as const].map(([id, label]) => (
                <button key={id} onClick={() => go(id)} className={`py-2 text-left font-display text-5xl ${active === id ? 'text-signal' : 'text-ink'}`}>
                  {label}
                </button>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
