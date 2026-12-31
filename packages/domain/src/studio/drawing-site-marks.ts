import type { PlanSide } from './drawing-equipment';
import { type RoofHeights, roofHeights } from './drawing-heights';
import { sizeWithin, wordsWide } from './drawing-letters';
import type { DrawingMark, Spot } from './drawing-marks';
import { seenOrder } from './drawing-order';
import { boxDrawn, cornersOf, type Room, wordsAmid } from './drawing-pen';
import type { PlanAsk } from './drawing-plan';
import { behindWords, roomOf, roomsMeet, type WordsPlaced } from './drawing-room';
import { ALONG, type Length, leadersDrawn, lengthWays } from './drawing-sizes';
import type { Thing } from './drawing-things';
import { type Across, ringOn, type ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import { insideRings } from './panel-quads';
import { roofKindOf } from './roof-kind';

/** What a site plan writes on its plan: the names of the things, the levels of the roofs, the whole lengths. */

const NAME = 3.4;
const LEAST = 2.2;
const LEVEL = 3.4;
const LEVEL_W = 14;
const LEVEL_H = 5.4;

/** A thing's name inside it, or beside it where it is too small. */
export function nameWays(says: string, room: Room): readonly (readonly DrawingMark[])[] {
  const { x, y, w, h } = room;
  const inside = Math.min(sizeWithin(says, NAME, w - 1), h * 0.8);
  const amid: Spot = [x + w / 2, y + h / 2];
  const soft = { ink: 'soft' } as const;
  return [
    ...(inside >= LEAST ? [[wordsAmid(says, amid, inside, soft)]] : []),
    [wordsAmid(says, [x + w + 1, amid[1]], LEAST, { ...soft, from: 'start' })],
    [wordsAmid(says, [x - 1, amid[1]], LEAST, { ...soft, from: 'end' })],
    [wordsAmid(says, [amid[0], y - 2], LEAST, soft)],
    [wordsAmid(says, [amid[0], y + h + 2], LEAST, soft)],
  ];
}

/** A level in its box, where it covers nothing that has a name. */
export function levelTag(says: string, at: Spot): readonly DrawingMark[] {
  const w = wordsWide(says, LEVEL) + 3;
  return [
    boxDrawn(
      { ink: 'ink', fill: 'paper', wide: 0.35 },
      { x: at[0] - w / 2, y: at[1] - LEVEL_H / 2, w, h: LEVEL_H },
    ),
    wordsAmid(says, at, LEVEL, { bold: true }),
  ];
}

/** Where a level is looked for on a roof: shares of its breadth and of its depth, or of a line on it. */
const SHARES = [0.5, 0.42, 0.58, 0.35, 0.65, 0.27, 0.73, 0.2, 0.8, 0.14, 0.86, 0.08, 0.92] as const;
/** A line may lie on the roof's outline: this share of the way in, it is on the roof. */
const IN = 0.02;

const spotsOver = ({ x, y, w, h }: Room): readonly Spot[] =>
  SHARES.flatMap((down) => SHARES.map((right): Spot => [x + w * right, y + h * down]));

/** Which roof is seen at a place of the sheet: the last one drawn there. */
function topAtOf({ document, scene }: PlanAsk, rings: readonly (readonly Spot[])[]) {
  const grounds = rings.map((ring) => ring.map(([east, north]) => ({ east, north })));
  const order = seenOrder(
    document,
    scene,
    rings.map((_, i) => i),
  );
  return ([east, north]: Spot): number | null =>
    order.findLast((i) => insideRings({ east, north }, [grounds[i] ?? []])) ?? null;
}

/**
 * The levels of the roofs, each on its own roof, beside its panels and its things where it has room there: one on a flat roof,
 * and on a slope one at its low edge and one at its top.
 */
export function levelsDrawn(
  ask: PlanAsk,
  things: readonly Thing[],
  place: ViewPlace,
  room: WordsPlaced,
  { place: words }: DrawingWords,
): readonly DrawingMark[] {
  const { document, scene, tables } = ask;
  const rings = document.roofs.map(({ corners }) => ringOn(place, corners));
  const topAt = topAtOf(ask, rings);
  return document.roofs.flatMap((roof, i) => {
    const [heights, ring] = [roofHeights(scene, i), rings[i]];
    if (heights === null || ring === undefined || roofKindOf(roof) === 'hole') return [];
    const own = roomOf(ring);
    const amid: Spot = [own.x + own.w / 2, own.y + own.h / 2];
    const stand = [
      ...tables.filter((table) => table.roof === i),
      ...things.filter(({ on }) => on === roof.id),
    ].map(({ ring: taken }) => roomOf(ringOn(place, taken)));
    const tagAt = (metres: number, spots: readonly Spot[]): readonly DrawingMark[] => {
      const free = spots.filter((spot) => stand.every((taken) => !roomsMeet(tagRoom(spot), taken)));
      const whole = free.filter((spot) => cornersOf(tagRoom(spot)).every((at) => topAt(at) === i));
      const ways = [...whole, ...free, ...spots].map((spot) => levelTag(words.level(metres), spot));
      return ways.find((way) => room.take(way)) ?? [];
    };
    const spotsOn = (lines: RoofHeights['tops']): readonly Spot[] =>
      lines
        .map((line) => ringOn(place, line))
        .flatMap(([from = amid, to = amid]) =>
          SHARES.map((share): Spot => between(from, to, share)),
        )
        .filter((spot) => topAt(between(spot, amid, IN)) === i);
    if (heights.tops.length === 0)
      return tagAt(
        heights.lowM,
        spotsOver(own).filter((spot) => topAt(spot) === i),
      );
    return [
      ...tagAt(heights.topM, spotsOn(heights.tops)),
      ...tagAt(heights.lowM, spotsOn(heights.lows)),
    ];
  });
}

const tagRoom = ([right, down]: Spot): Room => ({
  ...{ x: right - LEVEL_W / 2, y: down - LEVEL_H / 2 },
  ...{ w: LEVEL_W, h: LEVEL_H },
});

const between = ([x, y]: Spot, [toX, toY]: Spot, share: number): Spot => [
  x + (toX - x) * share,
  y + (toY - y) * share,
];

/** The whole site's two lengths, each at the side where fewer names stand, over the lines that cross it. */
export function sizesDrawn(
  long: Across,
  { x, y, w, h }: Room,
  many: Readonly<Record<PlanSide, readonly unknown[]>>,
  length: DrawingWords['length'],
  room: WordsPlaced,
): readonly DrawingMark[] {
  const OFF = 8;
  const atRight = many.left.length > many.right.length;
  const atTop = many.under.length > many.over.length;
  const [side, level] = [atRight ? x + w : x, atTop ? y : y + h];
  const [out, down] = [atRight ? OFF : -OFF, atTop ? -OFF : OFF];
  const lines: readonly Length[] = [
    {
      ...{ from: [side + out, y + h], to: [side + out, y] },
      says: length(long.up),
    },
    {
      ...{ from: [x, level + down], to: [x + w, level + down] },
      says: length(long.right),
    },
  ];
  const step = (by: number) => Math.sign(by);
  return [
    leadersDrawn([
      ...[y, y + h].map((at): [Spot, Spot] => [
        [side + step(out), at],
        [side + out, at],
      ]),
      ...[x, x + w].map((at): [Spot, Spot] => [
        [at, level + step(down)],
        [at, level + down],
      ]),
    ]),
    ...lines.flatMap((line) => {
      const ways = lengthWays(line, ALONG);
      const drawn = ways.find((way) => room.take(way)) ?? ways[0] ?? [];
      return [...behindWords(drawn), ...drawn];
    }),
  ];
}
