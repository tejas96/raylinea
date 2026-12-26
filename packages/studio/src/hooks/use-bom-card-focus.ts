'use client';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { focusFor, useKeyLast } from './use-key-last';

/** The control of a line in the list. */
const openerOf = (key: string): HTMLElement | null =>
  [...document.querySelectorAll<HTMLElement>('[data-line]')]
    .find((each) => each.dataset.line === key)
    ?.querySelector<HTMLElement>('.hg-bom-open') ?? null;

/** What had the focus in the list as a card opened: with a keyboard, the control that opened it. */
function pressedNow(): HTMLElement | null {
  const at = document.activeElement;
  return at instanceof HTMLElement && at.closest('.hg-bom-page') !== null ? at : null;
}

/**
 * The keyboard's way into a card over the BOM's list, and back: the card that opens takes the focus itself, so
 * no phone keyboard opens by it and Tab goes to its first field; it takes it again when the control in use goes
 * away under it; closed, the focus goes back to the line it was about, or to the control that opened it, or,
 * with both gone, to the title of the list.
 *
 * A press in the card leaves the field in hand first, or on touch what is typed there would come after the
 * press and undo it.
 */
export function useBomCardFocus(key: string): RefObject<HTMLElement | null> {
  const card = useRef<HTMLElement | null>(null);
  const keyed = useKeyLast();
  // Read as the card is first drawn: a field in it may take the focus before any effect runs.
  const [from] = useState(pressedNow);
  const inUse = useRef<Element | null>(null);
  useEffect(() => {
    const at = card.current;
    if (at === null) return;
    const onFocus = () => {
      inUse.current = document.activeElement;
    };
    const onPress = (event: MouseEvent) => {
      const field = document.activeElement;
      // To the card, never to nowhere: a focus on nothing goes to the map (`useFocusKept`).
      if (field instanceof HTMLInputElement && event.target !== field) focusFor(at, false);
    };
    at.addEventListener('focusin', onFocus);
    at.addEventListener('click', onPress, true);
    if (!at.contains(document.activeElement)) focusFor(at, keyed.current);
    return () => {
      at.removeEventListener('focusin', onFocus);
      at.removeEventListener('click', onPress, true);
      // A frame on: the list under the card takes presses again.
      requestAnimationFrame(() => {
        const now = document.activeElement;
        // On the map it is only for want of a control: Escape in a field leaves the focus nowhere.
        if (now !== document.body && now?.matches('.hg-studio-scene') !== true) return;
        const back =
          openerOf(key) ?? (from?.isConnected ? from : document.querySelector('.hg-bom-page h2'));
        if (!(back instanceof HTMLElement)) return;
        focusFor(back, keyed.current, { preventScroll: !keyed.current });
      });
    };
  }, [key, keyed, from]);
  useEffect(() => {
    if (document.activeElement !== document.body || inUse.current?.isConnected !== false) return;
    focusFor(card.current, keyed.current);
  });
  return card;
}
