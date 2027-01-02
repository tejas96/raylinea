import { LazyMotion } from 'motion/react-sync';
import type { ReactNode } from 'react';
import { whenQuiet } from '../primitives/quiet';
import { bringMoves } from './moves';

const features = async () => {
  await new Promise<void>((done) => whenQuiet(done));
  return (await bringMoves()).domMax;
};

/** Round the whole app: brings what moves its parts, once the page is there. */
export function MotionLater({ children }: { children: ReactNode }) {
  return <LazyMotion features={features}>{children}</LazyMotion>;
}
