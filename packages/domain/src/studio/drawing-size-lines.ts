import { sizeWithin } from './drawing-letters';
import type { DrawingMark, Spot } from './drawing-marks';
import { wordsDrawn } from './drawing-pen';
import { chainDrawn, type Length } from './drawing-sizes';

/** The lengths between the lines that something stands on, one after the other. */

/** Two things this near each other's line stand on one. */
export const LINE_M = 0.05;

/** Each line once, in order; what stands within `apartM` of one is on it. */
export function linesOf(all: readonly number[], apartM = LINE_M): readonly number[] {
  const lines: number[] = [];
  for (const at of [...all].sort((a, b) => a - b))
    if (at - (lines.at(-1) ?? Number.NEGATIVE_INFINITY) > apartM) lines.push(at);
  return lines;
}

/** One length, or from the least to the most of them, as they are said. */
export function spanSaid(
  all: readonly number[],
  says: (one: number) => string,
  span: (least: string, most: string) => string,
): string {
  const [least, most] = [says(Math.min(...all)), says(Math.max(...all))];
  return least === most ? least : span(least, most);
}

/** Equal lengths as one, for a line with too many of them: `9 × 3.375`. */
function runsSaid(gaps: readonly string[]): readonly string[] {
  const runs: [string, number][] = [];
  for (const gap of gaps) {
    const last = runs.at(-1);
    if (last?.[0] === gap) last[1] += 1;
    else runs.push([gap, 1]);
  }
  return runs.map(([gap, many]) => (many === 1 ? gap : `${many} × ${gap}`));
}

/** Past so many runs of lengths, the least and the most of them say it. */
const RUNS_MAX = 8;
const LETTERS = 3.4;

/** Where a chain of lengths stands: each of its ends on the paper, and how it is said. */
interface ChainPlace {
  readonly at: (end: number) => Spot;
  /** A length in the sheet's own words. */
  readonly says: (metres: number) => string;
  readonly span: (least: string, most: string) => string;
  /** Where the words stand in one line, and how wide, when the lengths are too many for a number each. */
  readonly words: Spot;
  readonly wide: number;
  readonly turnDeg?: number;
}

/** The lengths from each line to the next: a number on each, or all of them said on one line. */
export function gapsDrawn(
  ends: readonly number[],
  { at, says, span, words, wide, turnDeg }: ChainPlace,
): readonly DrawingMark[] {
  const long = ends.slice(1).map((to, i) => to - (ends[i] as number));
  const gaps = long.map((metres, i): Length => {
    const from = ends[i] as number;
    return { from: at(from), to: at(ends[i + 1] as number), says: says(metres) };
  });
  const drawn = chainDrawn(gaps);
  if (drawn !== null) return drawn;
  const runs = runsSaid(gaps.map((gap) => gap.says));
  const text =
    runs.length > RUNS_MAX
      ? span(says(Math.min(...long)), says(Math.max(...long)))
      : runs.join(' + ');
  const look = { ink: 'size', ...(turnDeg === undefined ? {} : { turnDeg }) } as const;
  return [wordsDrawn(text, words, sizeWithin(text, LETTERS, wide), look)];
}
