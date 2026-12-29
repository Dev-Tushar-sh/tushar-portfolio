import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useAnimate, useReducedMotion, type MotionValue, useMotionValueEvent } from 'framer-motion';
import { flyToTop } from '../lib/scroll';
import { play } from '../lib/sound';
import { ARRIVE_AT } from './FlyBy';
import Ship from './Ship';
import { ORBIT } from './ui';

/** Lands at the very end of the page. Launching it carries the visitor back to the top. */
export default function Rocket({ progress }: { progress: MotionValue<number> }) {
  const [landed, setLanded] = useState(false);
  const [flying, setFlying] = useState(false);
  const [ship, animate] = useAnimate<HTMLSpanElement>();
  const calm = useReducedMotion();
  useMotionValueEvent(progress, 'change', (v) => setLanded(v > 0.86));

  const launch = async () => {
    if (flying) return;
    if (calm) return flyToTop(0);
    setFlying(true);
    play('rocket');
    const h = window.innerHeight;
    await animate(ship.current, { x: [0, -2, 2, -2, 2, -1, 0], y: [0, 3, 2, 4, 2, 3, 0] }, { duration: 0.5 });
    flyToTop(2.7);
    // Lift off, then ride along while the page rushes past, ending up level with where the character will be.
    // Worked out from the layout, because the scene drifts a little while the page scrolls.
    const r = ship.current.getBoundingClientRect(), home = document.getElementById('home'), man = home?.querySelector<HTMLElement>('.character'), scene = man?.offsetParent as HTMLElement | null | undefined;
    const level = home && man && scene ? home.offsetHeight - scene.offsetHeight + man.offsetTop + man.offsetHeight * ARRIVE_AT - (r.y + r.height / 2) : 0;
    // Weave gently on the way up, leaning into each bend.
    const sway = Math.min(90, window.innerWidth * 0.12);
    animate(ship.current, { x: [0, -sway, 0, -sway * 0.6], rotate: [0, -13, 0, 13, 0, -9, 0] }, { duration: 2.5, ease: 'easeInOut' });
    await animate(ship.current, { y: [0, -h * 0.17, -h * 0.17, level + 26, level] }, { duration: 2.5, times: [0, 0.3, 0.42, 0.72, 1], ease: ['easeInOut', 'linear', 'easeInOut', 'linear'] });
    // At the top the hero takes over and flies it around the character. If the visitor scrolled elsewhere, just leave.
    // On a slow frame the page can arrive a moment after the rocket, so give it a little time.
    for (const end = performance.now() + 900; window.scrollY >= 120 && performance.now() < end; ) await new Promise(requestAnimationFrame);
    if (window.scrollY < 120) {
      const r = ship.current.getBoundingClientRect();
      window.dispatchEvent(new CustomEvent('rocket-home', { detail: { x: r.x + r.width / 2, y: r.y + r.height / 2 } }));
      ship.current.style.visibility = 'hidden';
    } else await animate(ship.current, { y: -h * 1.25 }, { duration: 0.8, ease: 'easeIn' });
    setFlying(false);
    setLanded(false);
  };

  // On the body, because the footer clips its contents and the rocket has to leave it.
  return createPortal(
    <AnimatePresence>
      {(landed || flying) && (
        <motion.button
          onClick={launch}
          aria-label="Back to the top"
          className="group fixed bottom-[88px] right-[max(16px,3.4vw)] z-40 flex flex-col items-center sm:bottom-10"
          initial={{ opacity: 0, y: -160 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          transition={{ duration: 1.3, ease: ORBIT }}
        >
          <span ref={ship} className="block">
            <span className={`block ${flying ? 'launched' : 'rocket'}`}>
              <Ship power={flying ? 'full' : 'idle'} />
            </span>
          </span>
          <span className={`mt-6 sm:mt-8 text-xs font-medium text-ink/75 transition-opacity duration-300 group-hover:text-ink ${flying ? 'opacity-0' : ''}`}>Back to top</span>
        </motion.button>
      )}
    </AnimatePresence>,
    document.body,
  );
}
