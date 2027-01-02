import { isMotionValue } from 'motion/react-sync';
import { moves } from './moves';

/**
 * What `motion/react` is in the web app (`next.config.ts` says so, for the parts of Animate UI too): each
 * part draws at once, and what moves it comes after the page answers (`MotionLater`).
 */
export * from 'motion/react-sync';
export { m as motion } from 'motion/react-sync';

/**
 * As long as nothing can move yet, a value is at its end at once. Called as the one of Motion is: its
 * overloads are checked where it is called.
 */
export const animate = (...run: readonly unknown[]): unknown => {
  const { animate: real } = moves.now ?? {};
  if (real !== undefined) return Reflect.apply(real, undefined, run);
  const [value, end] = run;
  if (isMotionValue(value)) value.jump(Array.isArray(end) ? end.at(-1) : end);
  return Object.assign(Promise.resolve(), { stop: () => undefined });
};
