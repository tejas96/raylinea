'use client';
import { type RefCallback, useCallback } from 'react';

/**
 * The control a finger is on stays under it (a platform adapter): in a box that
 * scrolls, a row that comes in or goes above the control last pressed would push it away, and the
 * next press at the same place would land on another row. The box scrolls by as much as the control
 * moved, so it stands where it stood: what the row pushes out of sight is the box's top, which a
 * scroll brings back. The control in hand is the one last pressed, or the one the keyboard's focus
 * came to; a press outside the box lets go of it.
 *
 * The box's stylesheet sets `overflow-anchor: none`: a browser that anchors a scroll by itself
 * would move the box too, and the two moves would add up.
 *
 * A row that comes in UNDER the control is not this adapter's: where the box stands on the foot and
 * grows up, no scroll puts the control back — such a row is placed above the control instead.
 */
export function usePressedKept(): RefCallback<HTMLElement> {
  return useCallback((box: HTMLElement | null) => {
    if (box === null) return;
    let pressed: Element | null = null;
    let stood = 0;
    /** Where a part stands in the box's whole length, whatever the box has scrolled. */
    const placeOf = (part: Element) =>
      part.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    const hold = (event: Event) => {
      const at = event.target;
      pressed = at instanceof Element && box.contains(at) ? at : null;
      if (pressed !== null) stood = placeOf(pressed);
    };
    const rows = new MutationObserver(() => {
      if (pressed === null) return;
      if (!pressed.isConnected) {
        pressed = null;
        return;
      }
      const stands = placeOf(pressed);
      if (stands === stood) return;
      box.scrollTop += stands - stood;
      stood = stands;
    });
    document.addEventListener('pointerdown', hold, true);
    // A key pressed on a control acts where the focus is: the keyboard's hand.
    box.addEventListener('focusin', hold);
    rows.observe(box, { childList: true, subtree: true, characterData: true });
    return () => {
      document.removeEventListener('pointerdown', hold, true);
      box.removeEventListener('focusin', hold);
      rows.disconnect();
    };
  }, []);
}
