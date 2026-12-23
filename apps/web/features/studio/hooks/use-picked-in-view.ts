'use client';
import { type RefObject, useEffect } from 'react';

/**
 * The picked one of a row that slides sideways comes whole into view: on a phone the third
 * picture stands cut, and a tap on it would leave its ring and its tick off the screen. Only the row
 * slides: a pick made from below it (the steel card's spacing, `M18`) never scrolls the sheet away from
 * the finger.
 */
export function usePickedInView(row: RefObject<HTMLElement | null>, picked: string | null): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new pick asks
  useEffect(() => {
    const strip = row.current;
    const at = strip?.querySelector('[role="radio"][aria-checked="true"]');
    if (strip == null || at == null) return;
    const room = strip.getBoundingClientRect();
    const box = at.getBoundingClientRect();
    const pad = Number.parseFloat(getComputedStyle(strip).scrollPaddingInlineStart) || 0;
    if (box.left < room.left + pad) strip.scrollBy({ left: box.left - room.left - pad });
    else if (box.right > room.right - pad) strip.scrollBy({ left: box.right - room.right + pad });
  }, [row, picked]);
}
