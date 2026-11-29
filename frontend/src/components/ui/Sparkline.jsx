import { motion, useReducedMotion } from 'motion/react';
import { DURATIONS, EASINGS } from '../../lib/motion';

export default function Sparkline({
  data = [],
  width = 84,
  height = 28,
  trend = 'flat',
  className = '',
}) {
  const prefersReduced = useReducedMotion();
  const nums = data.map(Number).filter(Number.isFinite);
  if (nums.length < 2) return null;

  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = max - min || 1;
  const pad = 2;

  const pathD = nums
    .map((val, idx) => {
      const x = pad + (idx / (nums.length - 1)) * (width - pad * 2);
      const y = height - pad - ((val - min) / span) * (height - pad * 2);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const strokeClass =
    trend === 'up' ? 'text-up' : trend === 'down' ? 'text-down' : 'text-accent';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      className={`${strokeClass} shrink-0 ${className}`}
    >
      <motion.path
        d={pathD}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: DURATIONS.slow, ease: EASINGS.easeOut }}
      />
    </svg>
  );
}
