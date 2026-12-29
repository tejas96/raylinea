'use client';
import { type RefObject, useEffect, useRef } from 'react';
import { focusFor, useKeyLast } from './use-key-last';

/** The control that had the focus last, and the line of the losses, or the tick's, it stands in. */
interface Held {
  readonly control: Element;
  readonly line: Element | null;
}

/**
 * The keyboard's way in the list of losses (the web's platform adapter): a control that goes away while it has
 * the focus, as the open slider at Escape or the way back to the usual value at its press, gives the focus to
 * the line it stood in, or to the list where that went too. Without it the focus would go to the map (`useFocusKept`), which the window covers.
 */
export function useLossFocus(): RefObject<HTMLDivElement | null> {
  const within = useRef<HTMLDivElement | null>(null);
  const keyed = useKeyLast();
  const held = useRef<Held | null>(null);
  useEffect(() => {
    const list = within.current;
    if (list === null) return;
    const onFocus = ({ target }: FocusEvent) => {
      held.current =
        target instanceof Element
          ? { control: target, line: target.closest('li, .hg-energy-every') }
          : null;
    };
    list.addEventListener('focusin', onFocus);
    return () => list.removeEventListener('focusin', onFocus);
  }, []);
  // After each draw: only a draw takes a control away.
  useEffect(() => {
    const was = held.current;
    if (was === null || was.control.isConnected) return;
    held.current = null;
    if (document.activeElement !== document.body) return;
    const line = was.line?.isConnected ? was.line : within.current;
    focusFor(line?.querySelector<HTMLElement>('button, input'), keyed.current);
  });
  return within;
}
