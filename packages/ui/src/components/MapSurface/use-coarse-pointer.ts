import { useMedia } from '../../primitives/use-media';

/**
 * Whether the main pointer is a finger. A media query, not a user-agent sniff, and it
 * re-evaluates when a mouse or a keyboard is attached. It answers `false` on the server and in the
 * first draw of a page the server drew, then the real answer.
 */
export function useCoarsePointer(): boolean {
  return useMedia('(pointer: coarse)');
}
