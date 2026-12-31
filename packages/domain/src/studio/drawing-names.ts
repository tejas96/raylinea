import { chainsDrawn } from './drawing-chains';
import { isNarrow, type TableGap } from './drawing-gaps';
import type { LayoutAsk, LayoutShown } from './drawing-layout-lists';
import type { DrawingMark, DrawingPart, SheetMark, Spot } from './drawing-marks';
import { marksOf } from './drawing-pen';
import { linesNumbered, planExtent, tableTag } from './drawing-plan';
import { roomOf, waysOffEdges, wordsPlaced } from './drawing-room';
import { lengthWays } from './drawing-sizes';
import { letterTag, type ThingNamed } from './drawing-things';
import { ringOn, type ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';

/** What an array layout writes on its plan: numbers, letters and lengths, none on another. */

interface Named {
  readonly marks: readonly SheetMark[];
  /** The narrow gaps that found no room for their number. */
  readonly unsaid: readonly TableGap[];
  /** How wide the numbers at the left of the plan are; 0 where each table has its own. */
  readonly aside: number;
}

/** From a corner of a thing to the middle of its letter. */
const CORNER = 3.3;

/**
 * Where the letter of each thing may stand: in its middle, else in a corner. The smallest thing first: a tank on
 * a stair room keeps the middle, and the stair room, larger, has its corners.
 */
const lettersOn = (things: readonly ThingNamed[], place: ViewPlace) =>
  things
    .flatMap(({ tag }) =>
      tag === null ? [] : [{ letter: tag.letter, room: roomOf(ringOn(place, tag.ring)) }],
    )
    .sort((a, b) => a.room.w * a.room.h - b.room.w * b.room.h)
    .map(({ letter, room: { x, y, w, h } }) => {
      const [left, right] = [x + CORNER, x + w - CORNER];
      const [top, low] = [y + CORNER, y + h - CORNER];
      const spots: readonly Spot[] = [
        [x + w / 2, y + h / 2],
        ...([left, right] as const).flatMap((at): Spot[] => [
          [at, top],
          [at, low],
        ]),
      ];
      return spots.map((spot) => letterTag(letter, spot));
    });

/**
 * The numbers of the tables, the letters of the things, the lengths round the plan, and each gap that has room
 * to be said; the narrow ones first. Where the tables have no room for a number no gap has either: the
 * list of places says them all.
 */
export function namesDrawn(
  ask: LayoutAsk,
  { roofs, tables, gaps }: LayoutShown,
  things: readonly ThingNamed[],
  place: ViewPlace,
  words: DrawingWords,
): Named {
  const room = wordsPlaced();
  const marks: SheetMark[] = [];
  // Numbers and letters lie over the lines of the lengths.
  const over: SheetMark[] = [];
  const add = (
    to: SheetMark[],
    of: DrawingPart,
    ways: readonly (readonly DrawingMark[])[],
  ): boolean => {
    const free = ways.find((way) => room.take(way));
    to.push(...marksOf(of, free ?? []));
    return free !== undefined;
  };
  for (const tags of lettersOn(things, place)) add(over, 'name', tags);
  const tags = tables.map((table) => tableTag(table, place));
  const small = tags.filter((tag) => tag === null).length * 2 > tables.length;
  const extent = planExtent(ask.document, roofs, ask.upDeg);
  const [left] = place.spot({ right: extent.right[0], up: 0 });
  const lines = small ? linesNumbered(tables, place, left - 1) : { marks: [], wide: 0 };
  const aside = small ? lines.wide + 1 : 0;
  add(marks, 'number', [lines.marks]);
  if (!small) for (const tag of tags) if (tag !== null) add(over, 'number', [tag]);
  const chains = chainsDrawn(ask.document, roofs, tables, place, words.length, aside);
  room.keep(chains);
  marks.push(...marksOf('size', chains));
  const outlines = [
    ...roofs.map((i) => ask.document.roofs[i]?.corners ?? []),
    ...tables.map(({ ring }) => ring),
    ...things.flatMap(({ tag }) => (tag === null ? [] : [tag.ring])),
  ].map((ring) => ringOn(place, ring));
  const saysGap = ({ from, to, metres }: TableGap): boolean => {
    if (small) return false;
    const says = words.length(metres);
    const ways = lengthWays({ from: place.put(from), to: place.put(to), says });
    return add(marks, 'size', waysOffEdges(outlines, ways));
  };
  const unsaid = [...gaps]
    .sort((a, b) => a.metres - b.metres)
    .filter((gap) => !saysGap(gap) && isNarrow(gap, ask.walkM));
  return { marks: [...marks, ...over], unsaid, aside };
}
