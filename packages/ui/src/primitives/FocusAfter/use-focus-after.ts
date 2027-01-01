import { useEffect, useInsertionEffect, useRef } from 'react';
import type { FocusAfter, LeavingPress } from './FocusAfter.types';

/** What the focus falls on when a control leaves a dialog or a panel, which keep it inside. */
const LAYER = '[data-slot="dialog-content"], [data-slot="drawer-content"]';

/** After the next frame, focus `focusAfter` — only when the focus left with the control. */
export function landFocusOn(focusAfter: FocusAfter): void {
  requestAnimationFrame(() => {
    const now = document.activeElement;
    const lost = now === null || now === document.body || now.matches(LAYER);
    if (lost) focusAfter.current?.focus({ preventScroll: true });
  });
}

/**
 * A control that removes itself wraps its press with this. When the control leaves the page after
 * a press and the focus left with it, the focus moves to `focusAfter` once the next frame has drawn
 * it — without scrolling. A control that stays (the retry failed again) keeps the focus, and focus
 * the person already moved elsewhere is never taken back.
 */
export function useFocusAfter(focusAfter: FocusAfter): LeavingPress {
  const land = () => landFocusOn(focusAfter);
  const landNow = useRef(land);
  useInsertionEffect(() => {
    landNow.current = land;
  });
  const pressed = useRef(false);
  useEffect(
    () => () => {
      if (pressed.current) landNow.current();
    },
    [],
  );
  return (press) => () => {
    pressed.current = true;
    press();
  };
}
