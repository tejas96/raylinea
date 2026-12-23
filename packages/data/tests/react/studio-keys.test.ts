import { describe, expect, it } from 'vitest';
import { deletesPickedRoof, enterSetsLength, typesText } from '../../src/react/studio-keys';

/** Which keys a focused control keeps, and which the studio takes. */
describe('typesText: only a field that takes text keeps Undo, Redo and Backspace', () => {
  it.each([
    // the focused control → it keeps the keys
    ['nothing', null, false],
    ['a text box', { tag: 'INPUT', type: 'text', editable: false }, true],
    ['a number box', { tag: 'INPUT', type: 'number', editable: false }, true],
    ['a box with no type', { tag: 'INPUT', type: null, editable: false }, true],
    ['a text area', { tag: 'TEXTAREA', type: null, editable: false }, true],
    ['an editable text', { tag: 'DIV', type: null, editable: true }, true],
    ['a slider', { tag: 'INPUT', type: 'range', editable: false }, false],
    ['a check box', { tag: 'INPUT', type: 'checkbox', editable: false }, false],
    ['a switch (a button)', { tag: 'BUTTON', type: 'button', editable: false }, false],
    ['a radio', { tag: 'INPUT', type: 'radio', editable: false }, false],
  ] as const)('%s: %s', (_why, field, keeps) => {
    expect(typesText(field)).toBe(keeps);
  });
});

describe('deletesPickedRoof: Delete, and the Mac laptop’s delete key (Backspace)', () => {
  it.each([
    ['Delete', true],
    ['Backspace', true],
    ['Enter', false],
    ['d', false],
  ] as const)('%s: %s', (key, deletes) => {
    expect(deletesPickedRoof(key)).toBe(deletes);
  });
});

describe('enterSetsLength: Enter sets the length only from a field, never from × or Change', () => {
  it.each([
    ['the length box', { tag: 'INPUT', type: 'text', editable: false }, true],
    ['the slider', { tag: 'INPUT', type: 'range', editable: false }, true],
    ['×', { tag: 'BUTTON', type: 'button', editable: false }, false],
    ['the keyboard switch', { tag: 'BUTTON', type: 'button', editable: false }, false],
    ['nothing', null, false],
  ] as const)('%s: %s', (_why, field, sets) => {
    expect(enterSetsLength(field)).toBe(sets);
  });
});
