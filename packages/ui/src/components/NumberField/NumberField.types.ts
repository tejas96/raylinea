import type { TranslatedText } from '@raylinea/contracts';

export type NumberFieldCommits = 'on-leave' | 'as-typed';

/**
 * Number entry. Commits once on blur or Enter; empty or invalid never commits (the last good value
 * is restored). Escape cancels the edit.
 *
 * **Out-of-range has two behaviours and the caller picks one.** `outOfRange="clamp"` (default) is the
 * dimension answer — the nearest legal value is committed and the field says so rather than snapping
 * silently. `outOfRange="refuse"` is the money answer: nothing is committed, and
 * the constraint is stated in place.
 *
 * **Money mode is `currency` plus `outOfRange="refuse"`**, and it also drops the steppers.
 */
export interface NumberFieldProps {
  /**
   * Each new number moves focus into the field — the caller's way to land a person on the first
   * field a refused form names. The figure it holds is picked with it, so what is typed takes its
   * place. Leave it unset and the field never takes focus on its own.
   */
  focusRequest?: number;
  /**
   * The figure, or none: with no `value` the field is UNSET — an empty box beside its unit, never
   * `0`. An empty draft committed on an unset field leaves it unset; `onCommit` only ever receives a
   * figure.
   */
  value?: number;
  /** Fires once, on blur or Enter. Never per keystroke, unless `commits` is `as-typed`. */
  onCommit?: (value: number) => void;
  /**
   * What the person already typed before the field was drawn — a digit typed on a slider that
   * turned into this field. The field opens holding it, as typed and not yet sent: it is focused
   * with it (give a `focusRequest`) and sends it like any typing, on blur or Enter.
   */
  startDraft?: string;
  /**
   * The person emptied a field that held a figure — a price taken away. Without it an
   * empty draft restores the last figure.
   */
  onClear?: () => void;
  /**
   * When a figure reaches `onCommit`. `on-leave` (default): once the field is left. `as-typed`:
   * also each figure the draft would commit, while it is typed; the draft stays as typed. For a
   * screen whose way on cannot wait for the field to be left: on touch a tap on a button does not
   * leave a field, and a number pad has no Done key. As typed, Escape has nothing to take back —
   * the figure was already reported — and a field with a bound reports the bound until the draft
   * is inside it.
   */
  commits?: NumberFieldCommits;
  min?: number;
  max?: number;
  /** The nudge size. Meaningless with `steppers={false}`, which is money's default. Default 1. */
  step?: number;
  /** Decimal places applied on commit. */
  precision?: number;
  label?: TranslatedText;
  /**
   * The label is spoken and not shown — a row of fields whose column already names them.
   * The field keeps its accessible name.
   */
  labelSpokenOnly?: boolean;
  /**
   * The input's accessible name **when no visible `label` is drawn** — a repeated line that labels
   * its column once (*"Share of Second instalment"*). The stepper buttons take the
   * same name. Ignored when `label` is set.
   */
  ariaLabel?: TranslatedText;
  unit?: string;
  hint?: TranslatedText;
  disabled?: boolean;
  density?: 'expressive' | 'functional';
  /**
   * **The caller's validation failure — this field is why the gate refused.** Danger ring, danger
   * words under the field, `aria-invalid`, and it survives focus: the component never sets or clears
   * it, because a gate's verdict is only revised by re-running the gate.
   *
   * It is not the field's own note about the figure just typed, which is announced (`NumberFieldNote`):
   * an `error` was already true, so it describes the field.
   */
  error?: TranslatedText;
  /**
   * Display the amount in the active market's currency and grouping. The field is
   * EDITED as a plain number and the committed value is always a number — formatting never leaks
   * into it. `unit` stays the suffix for "m" and "kWp" and is ignored here.
   *
   * It also **defaults `steppers` to false**: a payment is not arrived at by pressing +.
   *
   * The market's currency symbol (`useFormat`) stands beside the amount, always, on the side the
   * market writes it; the grouping is not applied while the amount is edited.
   */
  currency?: boolean;
  /**
   * **What happens to a value outside `min`/`max`.**
   *
   * `clamp` (default) — the dimension behaviour: the nearest legal value is committed and the field
   * says so rather than snapping silently.
   *
   * `refuse` — **nothing is committed.** The last good value is restored and the constraint is stated in
   * place in danger words. An amount is a
   * **record of something that happened**, so a clamp writes a figure the person did not type.
   */
  outOfRange?: OutOfRangeMode;
  /** Said after a refusal's own line: why the bound stands where it does. */
  refusalWhy?: TranslatedText | undefined;
  /**
   * Told as a figure is refused, in the same act: a *Done* beside the field that leaves it first
   * then knows to stay, so the refusal is read and not closed away.
   */
  onRefused?: () => void;
  /**
   * What a typed figure stands for, before `min` and `max` judge it: a datasheet prints a loss per
   * degree with or without its minus, and both are the one below zero. Unset, it stands for itself.
   */
  readAs?: (typed: number) => number;
  /**
   * The +/− buttons and the ArrowUp/ArrowDown nudge. Defaults to `!currency`: **`step` and stepper
   * buttons are a dimension's grammar**, and nobody arrives at a received payment by pressing + eleven
   * times. With them the figure sits centred between them; without, it starts at the left in
   * `Input`'s face, and the unit closes the field.
   */
  steppers?: boolean;
}

export type OutOfRangeMode = 'clamp' | 'refuse';
