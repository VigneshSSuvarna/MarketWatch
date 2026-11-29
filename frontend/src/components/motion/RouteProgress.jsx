import { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { EASINGS } from '../../lib/motion';

export default function RouteProgress() {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    return () => {};
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-50 h-0.5 pointer-events-none overflow-hidden"
    >
      <motion.div
        initial={{ scaleX: 0, opacity: 1 }}
        animate={
          prefersReduced
            ? { scaleX: 0.7, opacity: 1 }
            : { scaleX: [0, 0.45, 0.82, 0.95], opacity: 1 }
        }
        transition={{ duration: 1.2, ease: EASINGS.easeOut }}
        style={{ transformOrigin: 'left center' }}
        className="h-full w-full bg-accent shadow-[0_0_8px_var(--mw-accent)]"
      />
    </div>
  );
}
