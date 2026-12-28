import { type KeyField, typesText } from '@raylinea/data/react';

/** The focused control as the studio's keys read it (`typesText`, `enterSetsLength`). */
export function keyFieldOf(target: EventTarget | null): KeyField | null {
  if (!(target instanceof HTMLElement)) return null;
  const type = target instanceof HTMLInputElement ? target.type : null;
  return { tag: target.tagName, type, editable: target.isContentEditable };
}

/**
 * The parts that keep a letter or Delete typed in them: a menu, a list of options, a dialog, a sheet. A panel
 * marked `data-studio-keys` (Roofs) keeps none: the studio's letters work from inside it.
 */
const OWN_KEYS =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [contenteditable="true"]';
export const keysOwnedAt = (target: EventTarget | null) => {
  const owner = target instanceof Element ? target.closest(OWN_KEYS) : null;
  return owner !== null && !owner.hasAttribute('data-studio-keys');
};

/** Whether a key was pressed in what opens over the page: a menu, a list, a dialog, a side panel. */
export const keyOverPage = (target: EventTarget | null) =>
  target instanceof Element && target.closest('.hg-float') !== null;

/** A control that answers Enter, Space or an arrow itself: a button, a link, a slider, a switch. */
const CONTROL =
  'button, a[href], input, select, textarea, [role="button"], [role="radio"], [role="switch"], [role="slider"], [role="tab"], [role="checkbox"], [role="option"], [role="menuitem"]';

/**
 * Whether a key pressed anywhere on the page is the 3D's to act on (Enter, Delete on a picked part):
 * never one a part already took, one held with Ctrl, ⌘ or Alt (the browser's), one typed in a field,
 * or one a focused control answers itself (Enter on *Undo*, Delete on a slider's − button).
 */
export function keyForScene(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return false;
  const { target } = event;
  if (typesText(keyFieldOf(target)) || keysOwnedAt(target)) return false;
  return !(target instanceof Element && target.closest(CONTROL) !== null);
}
