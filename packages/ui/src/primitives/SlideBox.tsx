import { motion } from 'motion/react';
import type { CSSProperties, ReactNode, RefObject } from 'react';

interface SlideBoxProps {
  /** The box that scrolls. */
  ref: RefObject<HTMLDivElement | null>;
  className: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * A box that scrolls, and whose `motion` children slide to a new place in it. They are measured from the
 * box, so what comes or goes above it slides none of them. That takes two: the library measures from no
 * box that scrolls itself.
 */
export function SlideBox({ ref, className, style, children }: SlideBoxProps) {
  return (
    <motion.div layout="position" layoutRoot>
      <motion.div ref={ref} layoutScroll className={className} style={style}>
        {children}
      </motion.div>
    </motion.div>
  );
}
