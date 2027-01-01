import { type RefObject, useEffect, useState } from 'react';

/** The attribute a column's head says its column by. */
export const HEAD = 'data-column-head';

/**
 * The columns whose head stands in the board's window, by more than half. `null` until the browser
 * answers. `columns` names those there are, so a new set of them is watched anew.
 */
export function useShownColumns(
  board: RefObject<HTMLElement | null>,
  columns: string,
): ReadonlySet<string> | null {
  const [shown, setShown] = useState<ReadonlySet<string> | null>(null);
  useEffect(() => {
    const box = board.current;
    if (box === null || columns === '') return;
    const now = new Set<string>();
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const key = target.getAttribute(HEAD) ?? '';
          if (isIntersecting) now.add(key);
          else now.delete(key);
        }
        setShown(new Set(now));
      },
      { root: box, threshold: 0.6 },
    );
    for (const head of box.querySelectorAll(`[${HEAD}]`)) watch.observe(head);
    return () => watch.disconnect();
  }, [board, columns]);
  return shown;
}
