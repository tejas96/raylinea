import { type MotionValue, useMotionValueEvent } from 'motion/react';
import { useState } from 'react';
import { useCalm } from '../_ui/use-media';

/** True from one place of a move on. A visitor who wants less motion sees the end at once. */
export function usePassed(place: MotionValue<number>, from: number) {
  const calm = useCalm();
  const [passed, setPassed] = useState(false);
  useMotionValueEvent(place, 'change', (now) => setPassed(now >= from));
  return passed || calm;
}
