'use client';
import { type RefObject, useCallback, useInsertionEffect, useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

/** A box refused a typed text in the press or key under way. One for the page: a person has one press at a time. */
let refusedNow = false;
if (typeof window !== 'undefined') {
  // Each press and each key is a new act. On the window, before any part hears it and leaves its box.
  const begins = () => {
    refusedNow = false;
  };
  window.addEventListener('pointerdown', begins, { capture: true });
  window.addEventListener('keydown', begins, { capture: true });
}

/** Said by a number box over a `useDoneKeeps` button as it refuses what was typed (`NumberField.onRefused`, a length's box). */
export const typedRefused = (): void => {
  refusedNow = true;
};

/** The boxes that hold a text they refused: it stands in them until it is typed again or taken back. */
const standing = new Set<RefObject<HTMLElement | null>>();

/** Said by a box that keeps its refused text: while it `stands` on the page, no `useDoneKeeps` button goes on. */
export function useRefusalStands(box: RefObject<HTMLElement | null>, stands: boolean): void {
  // Before the paint, so a press that refuses the text finds it here in that same press.
  useLayoutEffect(() => {
    if (!stands) return;
    standing.add(box);
    return () => {
      standing.delete(box);
    };
  }, [box, stands]);
}

/** The first refused text on the page, brought into view with its reason; `false` where none shows. */
function refusalShown(): boolean {
  for (const { current } of standing) {
    if (current === null || current.getClientRects().length === 0) continue;
    current.scrollIntoView({ block: 'nearest' });
    return true;
  }
  return false;
}

/** Leaves the box being typed in, drawn at once: what comes next goes on with the number the box has just kept. */
export function boxLeft(): void {
  const at = document.activeElement;
  if (at instanceof HTMLElement) flushSync(() => at.blur());
}

/**
 * The button that goes on from boxes being typed in: *Done*, *Add*, *Keep*. Its press leaves the box in
 * hand, which keeps what was typed, and then goes on with it. A text refused in that press keeps the
 * page as it is, with the reason; so does one that still stands refused in its box (`useRefusalStands`).
 * A box that went back to its last good number holds nothing: the next press goes on. It acts the same
 * for a mouse, which leaves the box before the button hears it, a finger, which does not, and a key.
 */
export function useDoneKeeps(goOn: () => void): () => void {
  const next = useRef(goOn);
  useInsertionEffect(() => {
    next.current = goOn;
  });
  return useCallback(() => {
    boxLeft();
    // Read once: a press that comes as a click alone (a screen reader's) begins no act above.
    const refused = refusedNow;
    refusedNow = false;
    if (!refused && !refusalShown()) next.current();
  }, []);
}
