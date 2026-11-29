import { motion, useReducedMotion } from 'motion/react';
import { fadeIn, staggerContainer } from '../../lib/motion';

export default function Stagger({
  children,
  className = '',
  stagger = 0.06,
  inView = false,
}) {
  const prefersReduced = useReducedMotion();

  if (inView) {
    return (
      <motion.div
        variants={prefersReduced ? fadeIn : staggerContainer}
        custom={stagger}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={prefersReduced ? fadeIn : staggerContainer}
      custom={stagger}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}
