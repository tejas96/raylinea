import type { MenuItem, MenuProps } from './Menu.types';

/** What the menu calls a row: its key, else its words. */
export function menuItemName(item: MenuItem): string | undefined {
  return item.key ?? item.label ?? item.name;
}

/** A row's name, else its place among the rows. */
export function menuRowKey(item: MenuItem, index: number): string {
  return menuItemName(item) ?? `row-${index}`;
}

/** A chosen row's own act runs first; then the menu hears its name. */
export function actOnChoice(item: MenuItem, onSelect: MenuProps['onSelect']): void {
  item.onSelect?.();
  const key = menuItemName(item);
  if (onSelect !== undefined && key !== undefined) {
    onSelect(key);
  }
}

/**
 * Every menu's order: the safe rows as given, then the destructive ones, last and behind a gap —
 * so a delete is never the first row the keyboard lands on, and never sits among the safe acts.
 */
export function menuInSafeOrder(items: readonly MenuItem[]): MenuItem[] {
  const safe = items.filter((item) => item.destructive !== true);
  const risky = items.filter((item) => item.destructive === true);
  while (safe.at(-1)?.separator === true) safe.pop();
  if (risky.length === 0) return safe;
  if (safe.length === 0) return risky;
  return [...safe, { key: 'destructive-gap', separator: true }, ...risky];
}
