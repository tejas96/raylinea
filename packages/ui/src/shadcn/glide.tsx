import { motionTokens, useShouldReduceMotion } from '@animate-ui/react/utils/motion';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from './cn';

interface GlideProps {
  /** The fill's own name: the same one in every line of a list, so it is one fill that moves. */
  id: string;
  className?: string;
  children?: ReactNode;
}

/** The one fill of a list: it slides from the line that had it to the line that draws it now. */
export function Glide({ id, className, children }: GlideProps) {
  const calm = useShouldReduceMotion();
  return (
    <motion.span
      aria-hidden="true"
      layoutId={id}
      transition={calm ? { duration: 0 } : motionTokens.spring.highlight}
      className={cn('pointer-events-none absolute inset-0', className)}
    >
      {children}
    </motion.span>
  );
}
