import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { DURATIONS, EASINGS } from '../../lib/motion';

export default function AnimatedNumber({
  value,
  format = (n) => Math.round(n).toLocaleString('en-IN'),
  duration = DURATIONS.slow,
  className = '',
}) {
  const prefersReduced = useReducedMotion();
  const numericValue = Number(value);
  const isValid = Number.isFinite(numericValue);

  const [display, setDisplay] = useState(isValid ? numericValue : 0);
  const prevRef = useRef(isValid ? numericValue : 0);

  useEffect(() => {
    if (!isValid || prefersReduced) {
      prevRef.current = isValid ? numericValue : 0;
      return;
    }

    const from = prevRef.current;
    const controls = animate(from, numericValue, {
      duration,
      ease: EASINGS.easeOut,
      onUpdate: (latest) => setDisplay(latest),
      onComplete: () => {
        prevRef.current = numericValue;
      },
    });

    return () => {
      controls.stop();
      prevRef.current = numericValue;
    };
  }, [numericValue, isValid, prefersReduced, duration]);

  if (!isValid) {
    return <span className={`font-mono tabular-nums ${className}`}>—</span>;
  }

  const shown = prefersReduced ? numericValue : display;

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {format(shown)}
    </span>
  );
}
