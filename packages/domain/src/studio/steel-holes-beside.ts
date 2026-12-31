import { dot3, length3, minus3, unit3, type V3 } from './steel-maker';

/**
 * Which parts of a table stand beside a piece of it, found by their place along the table: a long row has
 * thousands of parts, and each piece touches only those next to it.
 */

/** The parts beside a piece, by its two ends; in the order they were given. */
export type Beside = (ends: readonly [V3, V3]) => readonly number[];

interface Part {
  readonly i: number;
  readonly ends: readonly [V3, V3];
}

/** No part touches a piece from farther than this. */
const BESIDE_M = 0.25;

/** The way along a table: from its first part to the one farthest from it. */
function wayOf(parts: readonly Part[]): V3 {
  const from = parts[0]?.ends[0] ?? [0, 0, 0];
  const offs = parts.map(({ ends }) => minus3(ends[0], from));
  return unit3(offs.reduce((far, off) => (length3(off) > length3(far) ? off : far), [0, 0, 0]));
}

export function besideOf(parts: readonly Part[]): Beside {
  const way = wayOf(parts);
  const reachOf = ([a, b]: Part['ends']) => {
    const [p, q] = [dot3(a, way), dot3(b, way)];
    return { low: Math.min(p, q), high: Math.max(p, q) };
  };
  const sorted = parts
    .map(({ i, ends }, nth) => ({ i, nth, ...reachOf(ends) }))
    .sort((p, q) => p.low - q.low);
  const longest = Math.max(0, ...sorted.map(({ low, high }) => high - low));
  /** The first part that starts at `m` or past it. */
  const firstFrom = (m: number): number => {
    let [from, to] = [0, sorted.length];
    while (from < to) {
      const middle = (from + to) >> 1;
      if ((sorted[middle]?.low ?? m) < m) from = middle + 1;
      else to = middle;
    }
    return from;
  };
  return (ends) => {
    const { low, high } = reachOf(ends);
    return sorted
      .slice(firstFrom(low - BESIDE_M - longest), firstFrom(high + BESIDE_M))
      .filter((part) => part.high >= low - BESIDE_M)
      .sort((p, q) => p.nth - q.nth)
      .map(({ i }) => i);
  };
}
