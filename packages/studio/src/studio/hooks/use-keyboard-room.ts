'use client';
import { type RefObject, useEffect } from 'react';
import { followProductSetup, productSetup } from '../../host/product-setup';

/** Less than this between the window and what is seen is the browser's own bars, not a keyboard. */
const KEYBOARD_MIN_PX = 120;

/** What takes typing. */
const FIELD = 'input, textarea, [contenteditable]';

/** On the field typed in, for the sheets' own styles (`studio-sheet.css`). */
const TYPED_IN = 'data-typed-in';

/** The row of a sheet a field stands in, or its box with the reason under it. */
const ROW = '.hg-sheet-row, fieldset';

/** The mark of the field typed in goes on from `was`; with no `next` the keyboard is gone and its row comes into view. */
function markTyped(was: Element | null, next: Element | null): Element | null {
  if (was === next) return next;
  was?.removeAttribute(TYPED_IN);
  if (next === null) was?.closest(ROW)?.scrollIntoView({ block: 'nearest' });
  else next.setAttribute(TYPED_IN, '');
  return next;
}

/**
 * The phone's keyboard (the platform adapter): while it is up, the studio's frame fits the part of
 * the screen above it — `--hg-seen-top` and `--hg-seen-height` with `data-keyboard` on the frame —
 * so a sheet at the foot sits on the keyboard and the camera frames the roof above the sheet. The
 * browser's own move of the page is undone, so the studio never slides out of sight.
 *
 * The field typed in wears `data-typed-in` until the keyboard is gone, also once it is left: a sheet shows
 * that field's row alone meanwhile, and a press on its foot, which leaves the field first, still finds the
 * foot under the finger. As the other rows come back that row is brought into view, with why its number
 * was refused.
 *
 * In the frame of a product this page's own window never shrinks, so the product tells what is seen.
 */
export function useKeyboardRoom(frame: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const seen = window.visualViewport;
    const node = frame.current;
    if (seen === null || node === null) return;
    let typedIn: Element | null = null;
    const follow = () => {
      const { top, height } = productSetup().seen ?? { top: seen.offsetTop, height: seen.height };
      // The layout's height, not the window's: on an iPhone the window's shrinks with the keyboard.
      // Only while a field takes typing: a pinch that zooms the page shrinks what is seen too. A
      // keyboard going down after the typing ends still covers the foot: the studio keeps to the part
      // above it until the page is whole, so its room never changes twice on the way down.
      const at = document.activeElement;
      const typing = at?.matches(FIELD) ?? false;
      const covered = document.documentElement.clientHeight - height > KEYBOARD_MIN_PX;
      const up = covered && (typing || node.dataset.keyboard === 'true');
      node.dataset.keyboard = String(up);
      node.style.setProperty('--hg-seen-top', `${top}px`);
      node.style.setProperty('--hg-seen-height', `${height}px`);
      if (typing || !up) typedIn = markTyped(typedIn, up ? at : null);
    };
    seen.addEventListener('resize', follow);
    seen.addEventListener('scroll', follow);
    document.addEventListener('focusin', follow);
    document.addEventListener('focusout', follow);
    const unfollow = followProductSetup(follow);
    follow();
    return () => {
      unfollow();
      seen.removeEventListener('resize', follow);
      seen.removeEventListener('scroll', follow);
      document.removeEventListener('focusin', follow);
      document.removeEventListener('focusout', follow);
      delete node.dataset.keyboard;
      typedIn?.removeAttribute(TYPED_IN);
    };
  }, [frame]);
}
