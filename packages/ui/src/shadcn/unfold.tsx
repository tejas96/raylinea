import {
  blur,
  ReducedMotionConfig,
  transition,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from './cn';

const SHUT = { height: 0, opacity: 0, filter: blur.disclosure };
/** At rest no `filter` is left: it would hold a fixed part inside to this box, not to the window. */
const OPEN = {
  height: 'auto',
  opacity: 1,
  filter: 'blur(0px)',
  transitionEnd: { filter: 'none' },
};

interface UnfoldProps {
  as?: 'div' | 'li';
  className?: string;
  children: ReactNode;
}

/**
 * A part that comes into the page and leaves it: it unfolds and pushes down what is under it, and
 * folds the same way. It stands right inside an `AnimatePresence`, with a `key`.
 */
export function Unfold({ as = 'div', className, children }: UnfoldProps) {
  const calm = useShouldReduceMotion();
  const unfold = useTempoTransition(transition.disclosure);
  const Part = motion[as];
  return (
    <ReducedMotionConfig>
      <Part
        className={cn('overflow-hidden', className)}
        initial={SHUT}
        animate={OPEN}
        exit={SHUT}
        // Calm, the room is there at once and the words only fade in.
        transition={calm ? { ...unfold, height: { duration: 0 } } : unfold}
      >
        {children}
      </Part>
    </ReducedMotionConfig>
  );
}
