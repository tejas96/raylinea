import { lineIn } from './drawing-cut';
import { linesWithin, wordsWide } from './drawing-letters';
import { marksBrief } from './drawing-line-room';
import type { DrawingMark, Spot } from './drawing-marks';
import { CAPS, type Room, wordsAmid, wordsDrawn } from './drawing-pen';
import { behindWords, lieIn, type WordsPlaced, wordsRoom } from './drawing-room';

/** What is written on a wall: the name of each box, and the marks of the cables. */

const NAMES = [3.4, 3, 2.6, 2.3] as const;
const LINE = 1.3;
const NAME = 2.8;

/** The name of a box in it, on as many lines as it needs, or turned; `null` where it has no room there. */
export function nameWithin(says: string, { x, y, w, h }: Room): readonly DrawingMark[] | null {
  const amid: Spot = [x + w / 2, y + h / 2];
  for (const size of NAMES) {
    const lines = linesWithin(says, size, w - 1.2);
    // A word cut in two is no name.
    if (lines.join(' ') !== says || lines.length * size * LINE > h - 1) continue;
    const from = amid[1] - ((lines.length - 1) / 2) * size * LINE;
    return lines.map((line, i) =>
      wordsAmid(line, [amid[0], from + i * size * LINE], size, { bold: true }),
    );
  }
  if (wordsWide(says, NAME) > h - 1.2 || NAME > w - 1) return null;
  return [wordsDrawn(says, [amid[0] + NAME * CAPS_HALF, y + h - 0.8], NAME, TURNED)];
}

const TURNED = { bold: true, turnDeg: 90 } as const;
const CAPS_HALF = CAPS / 2;

/** Where the name of a small box may stand beside it. */
export function namesBeside(
  says: string,
  { x, y, w, h }: Room,
): readonly (readonly DrawingMark[])[] {
  const middle = x + w / 2;
  const turned = middle + NAME * CAPS_HALF;
  return [
    wordsAmid(says, [middle, y - 2.2], NAME, { bold: true }),
    wordsAmid(says, [middle, y + h + 2.2], NAME, { bold: true }),
    wordsDrawn(says, [turned, y - 1.2], NAME, TURNED),
    wordsDrawn(says, [turned, y + h + 1.2], NAME, { ...TURNED, from: 'end' }),
  ].map((way) => [way]);
}

/** Marks whose longest stretches lie nearer than this to each other have one tag. */
const TOGETHER = 6;
const TAG = 2.8;
const TAG_RUNS = 3;
/** A stretch shorter than this has no tag. */
const TAGGED = 9;

/** The marks of the cables, each beside its longest stretch on the sheet. */
export function tagsOf(
  ways: readonly { readonly mark: number | null; readonly lines: readonly (readonly Spot[])[] }[],
  within: Room,
  taken: WordsPlaced,
): readonly DrawingMark[] {
  const all = ways.flatMap(({ lines }) => lines);
  const groups: { readonly marks: Set<number>; readonly from: Spot; readonly to: Spot }[] = [];
  const longs = new Map<number, readonly [Spot, Spot]>();
  const long = ([a, b]: readonly [Spot, Spot]) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (const { mark, lines } of ways) {
    if (mark === null) continue;
    for (const line of lines)
      line.slice(1).forEach((to, i) => {
        const [had, here] = [longs.get(mark), [line[i] as Spot, to] as const];
        if (had === undefined || long(here) > long(had) + 1) longs.set(mark, here);
      });
  }
  for (const [mark, [from, to]] of longs) {
    if (long([from, to]) < TAGGED) continue;
    const near = groups.find(
      (group) =>
        Math.hypot(group.from[0] - from[0], group.from[1] - from[1]) < TOGETHER &&
        Math.hypot(group.to[0] - to[0], group.to[1] - to[1]) < TOGETHER,
    );
    if (near === undefined) groups.push({ marks: new Set([mark]), from, to });
    else near.marks.add(mark);
  }
  return groups.flatMap(({ marks, from, to }) => {
    const says = marksBrief(
      [...marks].sort((a, b) => a - b),
      TAG_RUNS,
    );
    const level = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]);
    const ways = [0.5, 0.3, 0.7, 0.15, 0.85].flatMap((share) => {
      const [x, y] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
      const spots: readonly (readonly [Spot, 'start' | 'middle' | 'end'])[] = level
        ? [
            [[x, y - 1.4], 'middle'],
            [[x, y + 3.6], 'middle'],
          ]
        : [
            [[x + 2, y + 1], 'start'],
            [[x - 2, y + 1], 'end'],
          ];
      return spots.map(([at, side]) => [wordsDrawn(says, at, TAG, { from: side, ink: 'soft' })]);
    });
    // Beside its own line and on no other, where there is such a place.
    const free = ways.filter((way) => {
      const [room] = way.map(wordsRoom);
      return room && all.every((line) => lineIn(line, room).length === 0);
    });
    const way = [...free, ...ways].find((each) => lieIn(within, each) && taken.take(each));
    return way === undefined ? [] : [...behindWords(way), ...way];
  });
}
