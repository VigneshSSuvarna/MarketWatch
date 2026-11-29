import { motion, useReducedMotion } from 'motion/react';
import { SPRINGS } from '../../lib/motion';

export default function PressableCard({
  children,
  className = '',
  interactive = true,
  ...props
}) {
  const prefersReduced = useReducedMotion();

  if (!interactive || prefersReduced) {
    return (
      <div className={className} {...props}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={SPRINGS.snappy}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}
