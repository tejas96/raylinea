import { useEffect, useInsertionEffect, useRef } from 'react';

/** The attribute on a row of All steel that names the row Enter opens. */
export const ROW_OPENS = 'data-row-opens';

/**
 * All steel by keys alone: one Enter on a row opens its numbers. A press of a pointer on the
 * row lights it on the roof, and its arrow opens the numbers; a key's press goes straight on to them,
 * the keyboard path All steel → a row → its numbers.
 */
export function useRowEnterOpens(open: (table: number) => void): void {
  const latest = useRef(open);
  useInsertionEffect(() => {
    latest.current = open;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.repeat || !(event.target instanceof Element)) return;
      const row = event.target.closest(`[${ROW_OPENS}]`)?.getAttribute(ROW_OPENS) ?? null;
      if (row === null) return;
      // The press the browser makes of Enter on a button would light the row instead.
      event.preventDefault();
      latest.current(Number(row));
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);
}
