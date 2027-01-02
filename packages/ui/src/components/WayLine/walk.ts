import { theme } from '@raylinea/theme';
import { animate, type MotionValue } from 'motion/react';

const SECOND_MS = 1_000;

/** The roof goes along the line to its new place. */
export const walkTo = (place: MotionValue<number>, end: number) =>
  animate(place, end, {
    duration: theme.motion.durations.data / SECOND_MS,
    ease: [...theme.motion.easings['in-out']],
  });
