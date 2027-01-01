'use client';
import { type RefObject, useEffect } from 'react';

/**
 * A box that keeps the tallest height it has had since `since` last changed: a line that comes and goes
 * while its figures are worked out again (a tag, a note, a weight's quiet place) never moves what stands
 * round it, as a card that grows from the foot would move its whole top.
 */
export function useTallestHeld(box: RefObject<HTMLElement | null>, since: unknown): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new `since` measures afresh
  useEffect(() => {
    const element = box.current;
    if (element === null) return;
    let tallest = 0;
    const watch = new ResizeObserver(([entry]) => {
      const high = entry?.borderBoxSize[0]?.blockSize ?? 0;
      if (high <= tallest) return;
      tallest = high;
      element.style.minBlockSize = `${high}px`;
    });
    watch.observe(element);
    return () => {
      watch.disconnect();
      element.style.minBlockSize = '';
    };
  }, [box, since]);
}
