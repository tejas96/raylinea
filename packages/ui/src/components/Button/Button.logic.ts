import type { TranslatedText } from '@raylinea/contracts';
import { FIGURE_SLOT } from '@raylinea/domain';
import { reasonPage } from '../ActionReason/ActionReason.logic';
import type { ActionReasonSentence } from '../ActionReason/ActionReason.types';
import type { ButtonTone, ButtonVariant } from './Button.types';

/**
 * Off WITH a sentence to hear: the control stays reachable and its press opens the reason — a
 * `Button`'s pill or an `IconButton`'s circle alike. A spec with no sentence opens nothing and
 * describes nothing, so the control stays natively disabled.
 */
export function isStatedOff(
  disabled: boolean,
  disabledReason: ActionReasonSentence | undefined,
): boolean {
  return disabled && reasonPage(disabledReason) !== '';
}

/** A tone colours a secondary or ghost pill's words; the filled pills keep their own. */
export function toneOf(
  variant: ButtonVariant,
  tone: ButtonTone | undefined,
): ButtonTone | undefined {
  return variant === 'secondary' || variant === 'ghost' ? tone : undefined;
}

/** A retry the error state can draw: its act and its words. */
export interface RetryAct {
  retry: () => void;
  label: TranslatedText;
}

/**
 * A retry is drawn only with BOTH the act and the words — blank words are no words, since a button
 * with none has no accessible name.
 */
export function retryOf(
  onRetry: (() => void) | undefined,
  label: TranslatedText | undefined,
): RetryAct | null {
  if (onRetry === undefined || label === undefined || label.trim() === '') {
    return null;
  }
  return { retry: onRetry, label };
}

/** One stretch of a label: words, or a figure, its digits all one width. */
export interface LabelRun {
  readonly text: string;
  readonly figure: boolean;
}

/** The label's runs, each `FIGURE_SLOT` filled with its figure in the order the words hold them. */
export function labelRunsOf(label: string, figures: readonly string[]): readonly LabelRun[] {
  const pieces = label.split(FIGURE_SLOT);
  return pieces.flatMap((words, index) => {
    const filled = index < pieces.length - 1 ? figures[index] : undefined;
    return [
      ...(words === '' ? [] : [{ text: words, figure: false }]),
      ...(filled === undefined ? [] : [{ text: filled, figure: true }]),
    ];
  });
}
