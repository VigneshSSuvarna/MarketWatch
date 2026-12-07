import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { fadeIn, fadeUp } from '../../lib/motion';

export default function PageTransition({ routeKey, children, className = '' }) {
  const prefersReduced = useReducedMotion();
  const variants = prefersReduced ? fadeIn : fadeUp;

  return (
    <AnimatePresence initial={false}>
      <motion.main
        key={routeKey}
        variants={variants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className={className}
      >
        {children}
      </motion.main>
    </AnimatePresence>
  );
}