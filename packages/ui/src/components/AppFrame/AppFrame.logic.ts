/** A count as the menu draws it: past 99 the exact number is the page's to say. */
export function countDrawn(count: number, write: (count: number) => string): string {
  return count > 99 ? `${write(99)}+` : write(count);
}
