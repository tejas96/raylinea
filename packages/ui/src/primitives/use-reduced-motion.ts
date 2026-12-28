import { useMedia } from './use-media';

/**
 * Whether the person asked for reduced motion: read once here for every
 * component, never by its own `matchMedia`. A one-shot CSS motion needs no read — its duration
 * tokens fall to 1ms on their own; a motion the web drives from script asks this.
 */
export function useReducedMotion(): boolean {
  return useMedia('(prefers-reduced-motion: reduce)');
}
