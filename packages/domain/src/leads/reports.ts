/** What one costs on average, in whole minor units; `null` when nothing was paid or nobody came. */
export const costForEach = (cost: number | null, count: number): number | null =>
  cost === null || count === 0 ? null : Math.round(cost / count);

/** The one in the middle: a single lead that waited over a holiday does not make everybody slow. */
export function middleOf(values: readonly number[]): number | null {
  const sorted = [...values].sort((one, other) => one - other);
  return sorted[Math.floor((sorted.length - 1) / 2)] ?? null;
}
