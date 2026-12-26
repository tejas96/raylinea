'use client';
import { type RefObject, useEffect, useRef } from 'react';

/**
 * Whether the person's last act on the page was a key (the web's platform adapter): a focus the studio
 * moves for them — into a part that opens, back to the control that opened it — shows its ring after a
 * key, and moves as quietly as a tap after one.
 */
export function useKeyLast(): RefObject<boolean> {
  const keyed = useRef(false);
  useEffect(() => {
    const onKey = () => {
      keyed.current = true;
    };
    const onPress = () => {
      keyed.current = false;
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPress, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPress, true);
    };
  }, []);
  return keyed;
}

/**
 * Moves the focus to `control`, its ring shown only where the last act was a key (`focusVisible`, read
 * by Safari 18.4, Chrome 145 and Firefox 104; TypeScript's DOM types do not name it yet, and an older
 * browser keeps its own rule).
 */
export function focusFor(
  control: HTMLElement | null | undefined,
  keyed: boolean,
  options: FocusOptions = {},
): void {
  const ring: FocusOptions & { readonly focusVisible: boolean } = {
    ...options,
    focusVisible: keyed,
  };
  control?.focus(ring);
}
