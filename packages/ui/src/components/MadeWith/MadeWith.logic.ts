import type { TranslatedText } from '@raylinea/contracts';
import { FIGURE_SLOT } from '@raylinea/domain';
import { PRODUCT_NAME } from '../Wordmark/Wordmark.shapes';

/** The type size the logo stands in for, beside the line's small words. */
export const MARK_SIZE = 13;

/** The words on each side of the logo, and the whole line as it is heard. */
export function madeWithParts(line: TranslatedText) {
  const [before = '', after = ''] = line.split(FIGURE_SLOT).map((part) => part.trim());
  return { before, after, heard: line.replace(FIGURE_SLOT, PRODUCT_NAME) };
}
