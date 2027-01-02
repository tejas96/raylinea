import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

/** The height only: expressive is `control-h-md`, functional `control-h-sm`. */
export type InputDensity = 'expressive' | 'functional';

export interface InputProps {
  label?: TranslatedText;
  /** What a form and the browser's own filling call the field. */
  name?: string;
  /** What the browser may fill in by itself: `username`, `name`, `organization`. */
  autoComplete?: string;
  /** What the device types with, where the kind alone does not say it. */
  inputMode?: 'email' | 'tel' | 'text';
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
  /** Each keystroke. Not told in `commitOnBlur` mode. */
  onChange?: (value: string) => void;
  // biome-ignore lint/plugin/copy-prop-type: an example in words, or the record's own value in another language
  placeholder?: string;
  type?: InputType;
  density?: InputDensity;
  /**
   * Each new number moves focus into the field — the caller's way to land a person on the first
   * field a refused form names. Leave it unset and the field never takes focus on its own.
   */
  focusRequest?: number;
  /**
   * The field holds its whole value selected as it takes focus, so the first key typed replaces it —
   * a number opened to be typed again. Unset, the caret lands as the browser puts it.
   */
  selectOnFocus?: boolean;
  /** What is wrong, under the box, which it rings. It stands in place of the helper. */
  error?: TranslatedText;
  helper?: TranslatedText;
  disabled?: boolean;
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
  id?: string;
}

/**
 * The keyboard/entry kinds the field honours. `handle` is an address typed exactly as it
 * is — a UPI ID (`name@bank`): never capitalised, never corrected. `decimal` is a
 * number kept as typed — the decimal pad, but the field's words reach the caller whole, so a
 * caller's own reader refuses what is not a number with its reason, where `number` hands it
 * nothing for a value the browser cannot read. `coordinate` is a latitude or longitude, kept as typed: the
 * full keyboard, for its minus and its comma.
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

/**
 * The kinds a device must take exactly as typed: no capital first letter, no autocorrect, and written
 * from left to right in every language.
 */
export const EXACT_INPUT: ReadonlySet<InputType> = new Set([
  'email',
  'password',
  'url',
  'handle',
  'coordinate',
]);
