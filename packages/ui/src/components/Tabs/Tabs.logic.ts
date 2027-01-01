import type { TabItem } from './Tabs.types';

/** The tab a press or an arrow names, as the caller's own key. */
export function keyOf<Key extends string>(
  items: readonly TabItem<Key>[],
  value: unknown,
): Key | null {
  return items.find((item) => item.key === value)?.key ?? null;
}

/**
 * How far a row slides to show a whole tab, with some of the next one beside it; `null` where it is in
 * view. In a language read from the right both the places and the slide count down from zero.
 */
export function slideTo(
  tab: { readonly start: number; readonly width: number },
  row: { readonly scrollLeft: number; readonly clientWidth: number },
  beside: number,
): number | null {
  const from = tab.start - beside;
  const to = tab.start + tab.width + beside;
  if (from < row.scrollLeft) return from;
  if (to > row.scrollLeft + row.clientWidth) return to - row.clientWidth;
  return null;
}
