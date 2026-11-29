import { motion, useReducedMotion } from 'motion/react';
import { fadeIn, fadeUp } from '../../lib/motion';

export default function Reveal({
  children,
  className = '',
  delay = 0,
  inView = false,
  variants = fadeUp,
}) {
  const prefersReduced = useReducedMotion();
  const activeVariants = prefersReduced ? fadeIn : variants;

  if (inView) {
    return (
      <motion.div
        variants={activeVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        transition={delay ? { delay } : undefined}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={activeVariants}
      initial="hidden"
      animate="visible"
      transition={delay ? { delay } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
}
