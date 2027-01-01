/**
 * `FilterBar`'s own words (`packages/ui`'s `FilterBarWords`). What a filter asks about and its answers
 * are their module's.
 */
import type { Translator } from '../runtime';

const FILTER_BAR = {
  clear: /*i18n*/ { id: 'Clear filters' },
  chosen: /*i18n*/ { id: '{filter}: {answers}' },
  many: /*i18n*/ { id: '{count} chosen' },
} as const;

/** `write` puts a count in the company's own digits. */
export function filterBarWords(t: Translator['t'], write: (count: number) => string) {
  return {
    clear: t(FILTER_BAR.clear),
    chosen: (filter: string, answers: string) => t(FILTER_BAR.chosen, { filter, answers }),
    many: (count: number) => t(FILTER_BAR.many, { count: write(count) }),
  };
}
