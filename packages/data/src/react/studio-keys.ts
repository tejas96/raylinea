/** The focused control, as the studio's keys read it: its tag, its input type, whether it is editable text. */
export interface KeyField {
  readonly tag: string;
  readonly type: string | null;
  readonly editable: boolean;
}

/** Input types that take no text: a key pressed on one is the studio's. */
const NO_TEXT = new Set([
  'range',
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'color',
  'file',
]);

/**
 * A field that takes text keeps Undo, Redo and Backspace as its own; a slider, a switch, a check
 * or a button does not, so Ctrl/⌘+Z undoes the change just slid.
 */
export function typesText(field: KeyField | null): boolean {
  if (field === null) return false;
  if (field.editable || field.tag === 'TEXTAREA') return true;
  return field.tag === 'INPUT' && !NO_TEXT.has(field.type ?? 'text');
}

/** Delete, and the Mac laptop's delete key (Backspace), take away what is picked: the stairs, a line or a corner, else the roof. */
export function deletesPickedRoof(key: string): boolean {
  return key === 'Delete' || key === 'Backspace';
}

/** Enter in the length box sets the length only from a field (the box, the slider), never from × or Change. */
export function enterSetsLength(field: KeyField | null): boolean {
  return field !== null && (field.tag === 'INPUT' || field.tag === 'TEXTAREA');
}
