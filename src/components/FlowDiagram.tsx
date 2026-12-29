import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { Mission } from '../data/portfolioData';

const W = 720, H = 250, NW = 132, NH = 46;
const px = (col: number) => 1 + col * ((W - NW - 2) / 3);
const py = (row: number) => 1 + row * ((H - NH - 2) / 2);
const STEP = 0.55;

/** Architecture map. Each time `run` changes, a request travels through it. */
export default function FlowDiagram({ mission, run = 0, mini = false }: { mission: Mission; run?: number; mini?: boolean }) {
  const { nodes, edges } = mission.flow;
  const at = useMemo(() => Object.fromEntries(nodes.map((n) => [n.id, n])), [nodes]);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block w-full"
      role={mini ? undefined : 'img'}
      aria-hidden={mini || undefined}
      aria-label={mini ? undefined : `Architecture: ${edges.map(([a, b]) => `${at[a].label} to ${at[b].label}`).join(', ')}`}
    >
      {edges.map(([a, b]) => {
        const x1 = px(at[a].col) + NW, y1 = py(at[a].row) + NH / 2;
        const x2 = px(at[b].col), y2 = py(at[b].row) + NH / 2;
        const m = (x1 + x2) / 2;
        const d = `M${x1} ${y1} C${m} ${y1} ${m} ${y2} ${x2} ${y2}`;
        return (
          <g key={a + b} fill="none">
            <path d={d} stroke={mini ? mission.accent : '#fff'} strokeOpacity={mini ? 0.6 : 0.2} strokeWidth={mini ? 3 : 1.5} />
            {run > 0 && (
              <motion.path
                key={run}
                d={d}
                pathLength={1}
                stroke={mission.accent}
                strokeWidth={4}
                strokeLinecap="round"
                strokeDasharray="0.16 2"
                initial={{ strokeDashoffset: 0.16, opacity: 0 }}
                animate={{ strokeDashoffset: -1, opacity: [0, 1, 1, 0] }}
                transition={{ duration: STEP, delay: 0.15 + at[a].col * STEP, ease: 'linear' }}
              />
            )}
          </g>
        );
      })}
      {nodes.map((n) => (
        <g key={n.id}>
          <rect x={px(n.col)} y={py(n.row)} width={NW} height={NH} rx={9} fill={mini ? mission.accent : '#11141d'} fillOpacity={mini ? 0.22 : 1} stroke={mini ? mission.accent : '#fff'} strokeOpacity={mini ? 0.7 : 0.18} strokeWidth={mini ? 3 : 1.2} />
          {run > 0 && (
            <motion.rect
              key={run}
              x={px(n.col)} y={py(n.row)} width={NW} height={NH} rx={9}
              fill={mission.accent} stroke={mission.accent} strokeWidth={2}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.42, 0.13] }}
              transition={{ duration: 1.1, delay: 0.1 + n.col * STEP }}
            />
          )}
          {!mini && (
            <text x={px(n.col) + NW / 2} y={py(n.row) + NH / 2 + 5} textAnchor="middle" fontSize="14.5" fill="#f5f7fa" style={{ fontFamily: 'var(--font-mono)' }}>
              {n.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
