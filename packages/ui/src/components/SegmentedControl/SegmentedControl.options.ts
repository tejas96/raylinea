import type { TranslatedText } from '@raylinea/contracts';
import type { SegmentedControlProps, SegmentedOption } from './SegmentedControl.types';

/** An off segment that says why: `aria-disabled` and reachable, never natively `disabled`. */
type ReasonedOption = SegmentedOption & { disabledReason: TranslatedText };

/** The off segments that say why — each one's sentence is drawn under the control. */
export function reasonedOptions(options: readonly SegmentedOption[]): ReasonedOption[] {
  return options.filter(
    (option): option is ReasonedOption =>
      option.disabled === true && option.disabledReason !== undefined,
  );
}

/** Whether an option holds the value: with none chosen yet, no thumb is drawn on any of them. */
export function isChosen(options: readonly SegmentedOption[], value: string | null): boolean {
  return options.some((option) => option.value === value);
}

/** The chosen segment's place; with none chosen the first, which then takes the tab stop. */
export function selectedIndex(options: readonly SegmentedOption[], value: string | null): number {
  return Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
}

/**
 * A NAMED OR ERRORED CONTROL IS A FIELD — a `radiogroup` of `radio`s. Without a name
 * or an error it is a view switcher, a row of buttons.
 */
export function isFieldControl({
  label,
  ariaLabel,
  error,
}: Pick<SegmentedControlProps, 'label' | 'ariaLabel' | 'error'>): boolean {
  return label !== undefined || ariaLabel !== undefined || error !== undefined;
}
