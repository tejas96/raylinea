import type { TranslatedText } from '@raylinea/contracts';
import type { FiltersButtonProps } from './FilterBar.types';

/**
 * THE SQUARE HAS NO WORDS and the counter is a bare number, so the name is the whole sentence: left
 * to the content it would announce "3", saying nothing about what the 3 counts.
 */
export function filtersButtonName({
  count,
  label,
  activeLabel,
}: Pick<FiltersButtonProps, 'label' | 'activeLabel'> & { count: number }): TranslatedText {
  return count > 0 ? activeLabel(count) : label;
}
