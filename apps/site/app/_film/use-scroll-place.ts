import { type UseScrollOptions, useScroll, useSpring } from 'motion/react';
import type { RefObject } from 'react';

/** Follows the scroll a little late, so a hard wheel or a fast finger still moves the camera softly. */
const follow = { stiffness: 140, damping: 32, mass: 0.6, restDelta: 0.0005 } as const;

/** How far the page has moved through a part, from 0 to 1. */
export function useScrollPlace(
  target: RefObject<HTMLElement | null>,
  offset: UseScrollOptions['offset'],
) {
  const { scrollYProgress } = useScroll({ target, offset });
  return useSpring(scrollYProgress, follow);
}
