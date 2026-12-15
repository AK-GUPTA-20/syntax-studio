// Reusable Framer Motion presets & animation variants for Syntax Studio
// All transforms & opacities are GPU-composited and wrapped by <MotionConfig reducedMotion="user">.

export const STUDIO_EASE = [0.16, 1, 0.3, 1];

export const STUDIO_SPRING = {
  type: 'spring',
  stiffness: 320,
  damping: 30,
  mass: 0.9,
};

export const SNAPPY_SPRING = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.7,
};

export const fadeUpVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.52,
      delay,
      ease: STUDIO_EASE,
    },
  }),
};

export const fadeScaleVariants = {
  hidden: { opacity: 0, y: 14, scale: 0.97 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.55,
      delay,
      ease: STUDIO_EASE,
    },
  }),
};

export const fadeLeftVariants = {
  hidden: { opacity: 0, x: -16 },
  visible: (delay = 0) => ({
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.48,
      delay,
      ease: STUDIO_EASE,
    },
  }),
};

export const staggerContainerVariants = {
  hidden: {},
  visible: (staggerDelay = 0.065) => ({
    transition: {
      staggerChildren: staggerDelay,
      delayChildren: 0.04,
    },
  }),
};

export const staggerItemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.46,
      ease: STUDIO_EASE,
    },
  },
};

export const tabPanelVariants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: STUDIO_EASE },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.2, ease: 'easeIn' },
  },
};

export const modalBackdropVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.22 } },
  exit: { opacity: 0, transition: { duration: 0.18 } },
};

export const modalPanelVariants = {
  initial: { opacity: 0, scale: 0.96, y: 12 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: STUDIO_SPRING,
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 8,
    transition: { duration: 0.16, ease: 'easeIn' },
  },
};

export const toastVariants = {
  initial: { opacity: 0, y: -16, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1, transition: STUDIO_SPRING },
  exit: { opacity: 0, y: -12, scale: 0.96, transition: { duration: 0.18 } },
};

export const accordionContentVariants = {
  collapsed: { opacity: 0, height: 0 },
  expanded: {
    opacity: 1,
    height: 'auto',
    transition: {
      height: { duration: 0.3, ease: STUDIO_EASE },
      opacity: { duration: 0.22, delay: 0.06 },
    },
  },
};
