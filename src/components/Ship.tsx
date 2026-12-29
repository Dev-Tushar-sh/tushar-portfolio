import { useId } from 'react';
import { asset } from '../lib/scroll';

/** The rocket and its flame. `power` sets the length of the flame. */
export default function Ship({ power }: { power: 'idle' | 'cruise' | 'full' }) {
  const id = useId();
  const size = { idle: 'scale-y-[0.34] scale-x-[0.75] group-hover:scale-y-[0.5] group-hover:scale-x-[0.85]', cruise: 'scale-y-[1.15] scale-x-100', full: 'scale-y-[1.7] scale-x-[1.15]' }[power];
  return (
    <span className="relative block aspect-[294/640] h-[78px] sm:h-[100px]">
      <svg viewBox="0 0 80 100" className="flame absolute left-1/2 top-[93%] h-[62%] -translate-x-1/2 overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}fire`} x2="0" y2="1"><stop stopColor="#fff" /><stop offset=".24" className="burn" /><stop offset=".46" className="burn" /><stop offset=".74" className="burn tail" stopOpacity=".8" /><stop offset="1" className="burn tail" stopOpacity="0" /></linearGradient>
          <radialGradient id={`${id}glow`}><stop className="burn" stopOpacity=".6" /><stop offset="1" className="burn tail" stopOpacity="0" /></radialGradient>
        </defs>
        <g style={{ transformOrigin: '40px 0px', transformBox: 'view-box' }} className={`transition-transform duration-500 ${size}`}>
          <ellipse cx="40" cy="22" rx="38" ry="42" fill={`url(#${id}glow)`} />
          <path d="M25 0C21 28 33 62 40 96C47 62 59 28 55 0Z" fill={`url(#${id}fire)`} />
          <path d="M33 0C31 18 36 34 40 48C44 34 49 18 47 0Z" fill="#fff" />
        </g>
      </svg>
      <img src={asset('assets/rocket.webp')} alt="" className="relative size-full" />
    </span>
  );
}
