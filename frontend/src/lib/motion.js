export const EASINGS = {
  easeOut: [0.22, 1, 0.36, 1],
  easeInOut: [0.4, 0, 0.2, 1],
};

export const SPRINGS = {
  snappy: { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 },
  gentle: { type: 'spring', stiffness: 260, damping: 26, mass: 0.9 },
  bouncy: { type: 'spring', stiffness: 500, damping: 24, mass: 0.7 },
};

export const DURATIONS = {
  fast: 0.15,
  base: 0.25,
  slow: 0.5,
};

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: DURATIONS.base, ease: EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    transition: { duration: DURATIONS.fast, ease: EASINGS.easeOut },
  },
};

export const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATIONS.base, ease: EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: DURATIONS.fast, ease: EASINGS.easeOut },
  },
};

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: DURATIONS.base, ease: EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    transition: { duration: DURATIONS.fast, ease: EASINGS.easeOut },
  },
};

export const slideInLeft = {
  hidden: { opacity: 0, x: -14 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: DURATIONS.base, ease: EASINGS.easeOut },
  },
};

export const slideInRight = {
  hidden: { opacity: 0, x: 14 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: DURATIONS.base, ease: EASINGS.easeOut },
  },
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: (stagger = 0.06) => ({
    opacity: 1,
    transition: {
      staggerChildren: stagger,
      delayChildren: 0.02,
    },
  }),
};

export const listItem = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATIONS.base, ease: EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: DURATIONS.fast, ease: EASINGS.easeOut },
  },
};

export const pageTransitionVariants = {
  initial: { opacity: 0, y: 8, filter: 'blur(3px)' },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: DURATIONS.base, ease: EASINGS.easeOut },
  },
  exit: {
    opacity: 0,
    y: -6,
    filter: 'blur(2px)',
    transition: { duration: DURATIONS.fast, ease: EASINGS.easeOut },
  },
};

export const errorShake = {
  x: [0, -6, 6, -4, 4, 0],
  transition: { duration: 0.3, ease: 'easeOut' },
};
