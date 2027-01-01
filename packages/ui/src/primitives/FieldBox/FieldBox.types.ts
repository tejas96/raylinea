/**
 * The one box every field draws: its own quiet fill inside a strong hairline. Each field keeps its own
 * size and layout and hands its state here; the fill, the radius and the rings are decided once.
 */
export type FieldBoxDensity = 'expressive' | 'functional';

/**
 * The field's verdict on its value. Only an error rings: a success ring would differ from the
 * error's by hue alone, so a field states success in words under it.
 */
export type FieldBoxTone = 'none' | 'error';

export interface FieldBoxState {
  /**
   * The caret is in the field, or its list or calendar is open. Set from the field's own state,
   * never read from a pseudo-class: a clear button or a menu inside the box has focus of its own.
   */
  focused: boolean;
  tone?: FieldBoxTone;
  disabled?: boolean;
  density: FieldBoxDensity;
}
