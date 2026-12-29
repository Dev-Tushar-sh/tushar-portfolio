import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

/** Decorative space object that moves at its own pace as the page scrolls. */
export default function Drift({ src, className, travel = 120, turn = 0 }: { src: string; className: string; travel?: number; turn?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [travel, -travel]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-turn, turn]);
  return (
    <div ref={ref} aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
      <motion.img src={src} alt="" loading="lazy" style={{ y, rotate }} className="block w-full" />
    </div>
  );
}
