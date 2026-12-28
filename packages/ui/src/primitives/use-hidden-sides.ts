import { type RefObject, useEffect } from 'react';

/**
 * Says on a box that slides sideways whether something is hidden before what it shows
 * (`data-before`) and after it (`data-after`), for the shade its styles draw there. Written straight
 * on the element: it changes as the box slides, and nothing else redraws with it.
 */
export function useHiddenSides(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const box = ref.current;
    if (box === null) return;
    const say = () => {
      const from = Math.abs(box.scrollLeft);
      box.dataset.before = String(from > 1);
      box.dataset.after = String(from + box.clientWidth < box.scrollWidth - 1);
    };
    say();
    box.addEventListener('scroll', say, { passive: true });
    const room = new ResizeObserver(say);
    room.observe(box);
    for (const child of box.children) room.observe(child);
    return () => {
      box.removeEventListener('scroll', say);
      room.disconnect();
    };
  }, [ref]);
}
