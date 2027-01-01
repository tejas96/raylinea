import {
  ReducedMotionConfig,
  spring,
  transition,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';

/** A small part that pops in when it is needed and out when it is not: a spinner, a clear press. */
export function Pop({
  show,
  className,
  children,
}: {
  show: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const pop = useTempoTransition(spring.pop);
  const leave = useTempoTransition(transition.popOut);
  return (
    <ReducedMotionConfig>
      <AnimatePresence initial={false}>
        {show ? (
          <motion.span
            key="pop"
            className={className}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7, transition: leave }}
            transition={pop}
          >
            {children}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </ReducedMotionConfig>
  );
}
