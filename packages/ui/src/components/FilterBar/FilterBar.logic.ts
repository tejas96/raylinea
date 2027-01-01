import type { Filter, FilterSearch } from './FilterBar.types';

/**
 * How many answers a filter has, and the names it knows for them, in the list's own order. An answer
 * from an address may be no option, or not yet: it narrows the list all the same, so it counts.
 */
export function answersOf({ options, chosen }: Filter): {
  readonly count: number;
  readonly names: readonly string[];
} {
  const values = typeof chosen === 'string' ? [chosen] : (chosen ?? []);
  return {
    count: values.length,
    names: options.filter(({ value }) => values.includes(value)).map(({ label }) => label),
  };
}

export const isAsked = (filters: readonly Filter[], search: FilterSearch | undefined): boolean =>
  (search !== undefined && search.value !== '') ||
  filters.some((filter) => answersOf(filter).count > 0);

/** The set with one answer put in or taken out. */
export const toggled = (chosen: readonly string[], value: string): readonly string[] =>
  chosen.includes(value) ? chosen.filter((one) => one !== value) : [...chosen, value];
