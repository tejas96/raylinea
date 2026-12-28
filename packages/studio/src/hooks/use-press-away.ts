'use client';
import { type RefObject, useEffect, useInsertionEffect, useRef } from 'react';

const CAPTURE = { capture: true } as const;
const CAPTURE_ONCE = { capture: true, once: true } as const;

function stop(event: Event) {
  event.stopPropagation();
  event.preventDefault();
}

/**
 * The press in hand reaches nothing: this press-down, the lift that ends it and the click the
 * browser makes of the two. A press that ends with no click (a finger's drag, a press the system
 * takes) leaves the click's stop armed, so the next press or key lets it go before it can take a
 * click that is not this press's.
 */
function swallowPress(down: PointerEvent) {
  stop(down);
  const letGo = () => {
    document.removeEventListener('pointerup', stop, CAPTURE);
    document.removeEventListener('click', stop, CAPTURE);
    document.removeEventListener('pointerdown', letGo, CAPTURE);
    document.removeEventListener('pointercancel', letGo, CAPTURE);
    document.removeEventListener('keydown', letGo, CAPTURE);
  };
  document.addEventListener('pointerup', stop, CAPTURE_ONCE);
  document.addEventListener('click', stop, CAPTURE_ONCE);
  document.addEventListener('pointerdown', letGo, CAPTURE_ONCE);
  document.addEventListener('pointercancel', letGo, CAPTURE_ONCE);
  document.addEventListener('keydown', letGo, CAPTURE_ONCE);
}

/**
 * A press outside a part that is open (a platform adapter): it runs `onAway`. A press inside the
 * part is not away, nor one in a list or a bubble that floats over the page (one of the part's own is
 * drawn outside it), nor one inside `keep` — the control that opened the part, which closes it
 * itself. A press inside `closesOnly` runs `onAway` and does nothing else: it is aimed at no
 * control, so what lies under it (a roof, a day's path, the camera) must not answer it.
 */
export function usePressAway(
  part: RefObject<HTMLElement | null>,
  open: boolean,
  /** Told the press, so a part can tell where it went. */
  onAway: (press: PointerEvent) => void,
  /** A selector of what else is not away. */
  keep?: string,
  /** A selector of where a press away only closes the part. */
  closesOnly?: string,
): void {
  const away = (press: PointerEvent) => onAway(press);
  const awayNow = useRef(away);
  useInsertionEffect(() => {
    awayNow.current = away;
  });
  useEffect(() => {
    if (!open) return;
    const pressed = (event: PointerEvent) => {
      const at = event.target;
      if (!(at instanceof Element) || part.current?.contains(at)) return;
      if (at.closest('.hg-float') !== null) return;
      if (keep !== undefined && at.closest(keep) !== null) return;
      if (closesOnly !== undefined && at.closest(closesOnly) !== null) swallowPress(event);
      awayNow.current(event);
    };
    document.addEventListener('pointerdown', pressed, true);
    return () => document.removeEventListener('pointerdown', pressed, true);
  }, [open, part, keep, closesOnly]);
}

/**
 * A box being typed in, left by a press outside it (a platform adapter): a finger on a control never moves
 * the focus itself. A press on a button leaves the box with its click, just before the button hears it: a
 * box left as the finger lands may change its card, and the button is no longer under the finger. Any
 * other press leaves it at once.
 */
export function usePressLeaves(
  box: RefObject<HTMLElement | null>,
  typing: boolean,
  /** Told what was pressed. */
  onLeave: (at: Element) => void,
): void {
  const leaveNow = useRef(onLeave);
  useInsertionEffect(() => {
    leaveNow.current = onLeave;
  });
  useEffect(() => {
    if (!typing) return;
    const leaves = (onButton: boolean) => (event: Event) => {
      const at = event.target;
      if (!(at instanceof Element) || box.current?.contains(at)) return;
      if ((at.closest('button') !== null) === onButton) leaveNow.current(at);
    };
    const pressed = leaves(false);
    const clicked = leaves(true);
    document.addEventListener('pointerdown', pressed, true);
    document.addEventListener('click', clicked, true);
    return () => {
      document.removeEventListener('pointerdown', pressed, true);
      document.removeEventListener('click', clicked, true);
    };
  }, [box, typing]);
}
