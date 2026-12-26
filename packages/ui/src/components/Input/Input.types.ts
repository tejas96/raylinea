import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { FieldOverrideSpec } from '../FieldOverride/FieldOverride.types';
import type { ValueSourceLevel, ValueSourceSpec } from '../ValueSource/ValueSource.types';

/** Density changes the SIZE only — the well is the same in both.
 *  expressive = 54px, functional = 40px. */
export type InputDensity = 'expressive' | 'functional';

export interface InputProps {
  label?: TranslatedText;
  /**
   * The label is spoken and not shown — a row of fields whose column already names them.
   * The field keeps its accessible name.
   */
  labelSpokenOnly?: boolean;
  value?: string;
  /**
   * The most characters the value may hold — the server's own limit, read from its owner (a
   * person's name, a city); typing stops there, so a long value is never refused after the send.
   */
  maxLength?: number;
  /**
   * The DS declares this as a DOM change event; the shared contract hands back the value instead,
   * so both platforms call it the same way. Ignored in `commitOnBlur` mode.
   */
  onChange?: (value: string) => void;
  // biome-ignore lint/plugin/copy-prop-type: an example in words, or the record's own value in another language
  placeholder?: string;
  /**
   * The DS passes this straight to the DOM `type`. Both platforms narrow it to the set that has a
   * native counterpart on each; anything else falls back to plain text.
   */
  type?: InputType;
  /** expressive = 54px, functional = 40px — size only, never the ground */
  density?: InputDensity;
  /**
   * Each new number moves focus into the field — the caller's way to land a person on the first
   * field a refused form names. Leave it unset and the field never takes focus on its own.
   */
  focusRequest?: number;
  /**
   * The field holds its whole value selected as it takes focus, so the first key typed replaces it —
   * a number opened to be typed again. Unset, the caret lands as the platform puts it.
   */
  selectOnFocus?: boolean;
  /** error message — inset 1.5px danger ring + text below */
  error?: TranslatedText;
  /**
   * The confirming words — drawn under the field with the success mark, never as a ring: a
   * success ring differs from the error ring by hue alone. Replaces the helper, as an
   * error does; an error wins.
   */
  success?: TranslatedText;
  helper?: TranslatedText;
  disabled?: boolean;
  /** monospace value (IDs, kWh, coordinates, invoice numbers) */
  mono?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  /**
   * Commit-once mode, opt-in: the field keeps a local draft and stops calling
   * `onChange` per keystroke.
   */
  commitOnBlur?: boolean;
  /**
   * Fires ONCE on blur or Enter, and only when the text actually changed. Always a string — numeric
   * entry with clamping, refusal and correction belongs to `NumberField`.
   */
  onCommit?: (value: string) => void;
  /**
   * The person emptied a field that held words, in commit-once mode — a typed name taken away. Without
   * it an empty draft restores the last value, as `NumberField` does.
   */
  onClear?: () => void;
  /**
   * A person replaced a derived default. One treatment, rendered by `FieldOverride`:
   * marker → superseded value → reset, directly under the field and above helper/error text.
   */
  override?: FieldOverrideSpec | ReactNode;
  /**
   * Which layer supplied this value, rendered by `ValueSource`. **Mutually exclusive
   * with `override`** — the field renders one or the other, never both.
   */
  attribution?: ValueSourceSpec | ValueSourceLevel | ReactNode;
  id?: string;
}

/**
 * The keyboard/entry kinds both platforms can honour. `handle` is an address typed exactly as it
 * is — a UPI ID (`name@bank`): the `@` keyboard, never capitalised, never corrected. `decimal` is a
 * number kept as typed — the decimal pad, but the field's words reach the caller whole, so a
 * caller's own reader refuses what is not a number with its reason, where `number` hands it
 * nothing for a value the browser cannot read. `coordinate` is a latitude or longitude, kept as typed: a
 * keyboard with the minus of the south and the west and the comma of a whole pair, on its digits where
 * the device has such a one.
 */
export type InputType =
  | 'text'
  | 'email'
  | 'password'
  | 'search'
  | 'tel'
  | 'url'
  | 'number'
  | 'decimal'
  | 'coordinate'
  | 'handle';

/** The kinds a device must take exactly as typed: no capital first letter, no autocorrect. */
export const EXACT_INPUT: ReadonlySet<InputType> = new Set([
  'email',
  'password',
  'url',
  'handle',
  'coordinate',
]);
