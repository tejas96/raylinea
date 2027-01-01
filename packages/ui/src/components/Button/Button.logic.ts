import { FIGURE_SLOT } from '@raylinea/domain';
import type { ButtonTone, ButtonVariant } from './Button.types';

/** A tone colours a secondary or ghost button's words; the filled pills keep their own. */
export function toneOf(
  variant: ButtonVariant,
  tone: ButtonTone | undefined,
): ButtonTone | undefined {
  return variant === 'secondary' || variant === 'ghost' ? tone : undefined;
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
