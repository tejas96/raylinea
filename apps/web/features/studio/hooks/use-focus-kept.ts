'use client';
import { type RefObject, useEffect, useInsertionEffect, useRef } from 'react';

/**
 * Focus never drops to the page (a platform adapter): a control that goes with its
 * press — a note's act, a Roofs row's delete, copy or × — leaves the focus nowhere, and the next
 * key would be lost. Once the focus has left a part of the studio and landed on no control, it
 * goes to the map (`toMap`), where the studio's keys answer; a note that has an act of its own
 * takes it first (`StudioBottomBar`).
 */
export function useFocusKept(map: RefObject<HTMLElement | null>, toMap: () => void): void {
  const toMapNow = useRef(toMap);
  useInsertionEffect(() => {
    toMapNow.current = toMap;
  });
  useEffect(() => {
    // The studio's frame: the map stands across it, its first part.
    const box = map.current?.parentElement ?? null;
    if (box === null) return;
    let wait = 0;
    const left = () => {
      window.clearTimeout(wait);
      wait = window.setTimeout(() => {
        if (box.isConnected && document.activeElement === document.body) toMapNow.current();
      }, 0);
    };
    box.addEventListener('focusout', left);
    return () => {
      window.clearTimeout(wait);
      box.removeEventListener('focusout', left);
    };
  }, [map]);
}
