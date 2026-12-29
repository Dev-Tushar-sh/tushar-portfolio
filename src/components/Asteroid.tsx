import { useRef } from 'react';
import { motion, useAnimate, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { play } from '../lib/sound';
import { asset } from '../lib/scroll';

/** A drifting rock. Drag it and it floats back; tap it and it gets knocked away from the tap. */
export default function Asteroid({ n, className, travel, float = 9 }: { n: 1 | 2 | 3; className: string; travel: number; float?: number }) {
  const place = useRef<HTMLDivElement>(null);
  const [rock, animate] = useAnimate<HTMLImageElement>();
  const calm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: place, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [travel, -travel]);

  const knock = (cx: number, cy: number) => {
    play('knock');
    if (calm) return;
    const r = rock.current.getBoundingClientRect();
    const dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, l = Math.hypot(dx, dy) || 1;
    const spin = dx > 0 ? 38 : -38;
    animate(rock.current, { x: [0, (dx / l) * 90, 0], y: [0, (dy / l) * 60 - 14, 0], rotate: [0, spin, 0] }, { duration: 3.2, times: [0, 0.26, 1], ease: ['easeOut', 'easeInOut'] });
  };

  return (
    <div ref={place} aria-hidden="true" className={`pointer-events-none absolute z-20 ${className}`}>
      <motion.div style={{ y }}>
        <motion.div
          className="pointer-events-auto cursor-grab active:cursor-grabbing"
          drag
          dragSnapToOrigin
          dragElastic={0.9}
          dragTransition={{ bounceStiffness: 26, bounceDamping: 7 }}
          whileHover={{ scale: 1.06 }}
          whileDrag={{ scale: 1.1 }}
          onTap={(e) => { const p = e as PointerEvent; knock(p.clientX, p.clientY); }}
        >
          <div className="adrift" style={{ '--t': `${float}s` } as React.CSSProperties}>
            <img ref={rock} src={asset(`assets/asteroid-${n}.webp`)} alt="" draggable={false} loading="lazy" className="block w-full select-none" />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
