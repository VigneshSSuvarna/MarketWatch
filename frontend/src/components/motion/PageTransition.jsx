import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { fadeIn, pageTransitionVariants } from '../../lib/motion';

export default function PageTransition({ routeKey, children, className = '' }) {
  const prefersReduced = useReducedMotion();
  const variants = prefersReduced ? fadeIn : pageTransitionVariants;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        key={routeKey}
        variants={variants}
        initial={prefersReduced ? 'hidden' : 'initial'}
        animate={prefersReduced ? 'visible' : 'animate'}
        exit="exit"
        className={className}
      >
        {children}
      </motion.main>
    </AnimatePresence>
  );
}
