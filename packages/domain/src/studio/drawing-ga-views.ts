import { standsAt } from './drawing-ga-parts';
import type { TableKind } from './drawing-ga-seen';
import type { SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf } from './drawing-pen';
import { gapsDrawn, linesOf } from './drawing-size-lines';
import { leadersDrawn, lengthWays } from './drawing-sizes';
import { type SteelBox, underOf } from './drawing-steel-boxes';
import {
  farthestFirst,
  fromFloorUp,
  type SteelSeen,
  seenFrom,
  steelDrawn,
} from './drawing-steel-looks';
import { type Across, type Extent, extentOf, type ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';

/** A kind of table from above and from before it, with its lengths. */

/** From a view to its first line of lengths, and from there to the next. */
export const FIRST = 7;
export const NEXT = 7.5;
/** The floor runs so far past a table, in metres. */
export const FLOOR_M = 0.3;

/** A table's panels, as far as they reach along it, up its floor and over it. */
interface PanelsReach {
  readonly right: readonly [number, number];
  readonly deep: readonly [number, number];
  /** The low edge and the high one, on the panels' back. */
  readonly high: readonly [number, number];
  /** How far up the floor the high one stands: in the middle of a tent. */
  readonly ridge: number;
}

const reachOf = (all: readonly number[]): readonly [number, number] => [
  all.reduce((a, b) => Math.min(a, b), Number.POSITIVE_INFINITY),
  all.reduce((a, b) => Math.max(a, b), Number.NEGATIVE_INFINITY),
];

export function panelsReach({ boxes }: Pick<TableKind, 'boxes'>): PanelsReach {
  // By their backs, where every other sheet reads a table: the glass lies a hair nearer its low edge.
  const backs = boxes.flatMap(({ of, corners }) => (of === 'panel' ? underOf(corners) : []));
  const high = reachOf(backs.map(([, , up]) => up));
  return {
    right: reachOf(backs.map(([right]) => right)),
    deep: reachOf(backs.map(([, deep]) => deep)),
    high,
    ridge: backs.find(([, , up]) => up === high[1])?.[1] ?? 0,
  };
}

/** Whether a panel's glass looks to a person before the table: it then hides what is under it. */
const looksHere = ({ box: { of, corners } }: SteelSeen): boolean => {
  const [back, , , , glass] = corners;
  return of === 'panel' && glass[1] <= back[1];
};

const isPanel = ({ box }: SteelSeen): boolean => box.of === 'panel';

/** From above: the panels first, and the steel over them, for it is what is built. */
export function fromAbove(boxes: readonly SteelBox[]): readonly SteelSeen[] {
  const seen = seenFrom(boxes, ([right, up, high]) => ({ right, up, farM: -high }));
  return [...seen.filter(isPanel), ...fromFloorUp(seen.filter((one) => !isPanel(one)))];
}

/** From before the low edge. */
export function fromBefore(boxes: readonly SteelBox[]): readonly SteelSeen[] {
  const seen = farthestFirst(seenFrom(boxes, ([right, farM, up]) => ({ right, up, farM })));
  return [...seen.filter((one) => !looksHere(one)), ...seen.filter(looksHere)];
}

/** How far some parts reach on the paper, with the floor under them. */
export function seenExtent(seen: readonly SteelSeen[], floor: readonly Across[]): Extent {
  return extentOf([...seen.flatMap(({ ring }) => ring), ...floor]);
}

/** The first place of a length's number, with its line. */
export const lengthDrawn = (from: Spot, to: Spot, says: string) =>
  lengthWays({ from, to, says })[0] ?? [];

/** The table from above, with its lengths under it and at its left. */
export function topDrawn(
  { boxes }: Pick<TableKind, 'boxes'>,
  place: ViewPlace,
  words: DrawingWords,
): readonly SheetMark[] {
  const { right, deep } = panelsReach({ boxes });
  const put = (at: number, up: number): Spot => place.spot({ right: at, up });
  const seen = fromAbove(boxes);
  const { right: across, up } = seenExtent(seen, []);
  const [left, under] = put(across[0], up[0]);
  const lines = linesOf(standsAt(boxes).map((at) => at.right));
  const [first, second] = [under + FIRST, under + FIRST + (lines.length > 1 ? NEXT : 0)];
  const aside = left - FIRST;
  const { exact, span } = words.steel;
  const onX = (at: number) => put(at, 0)[0];
  const [low, high] = [put(0, deep[0])[1], put(0, deep[1])[1]];
  return [
    ...steelDrawn(seen, place.spot),
    ...marksOf('size', [
      leadersDrawn([
        ...lines.map((at): readonly [Spot, Spot] => [
          [onX(at), under],
          [onX(at), first],
        ]),
        ...right.map((at): readonly [Spot, Spot] => [
          [onX(at), low],
          [onX(at), second],
        ]),
        ...[low, high].map((y): readonly [Spot, Spot] => [
          [onX(right[0]), y],
          [aside, y],
        ]),
      ]),
      ...(lines.length > 1
        ? gapsDrawn(lines, {
            ...{ says: exact, span, at: (at) => [onX(at), first] },
            ...{ words: [onX(right[0]), first - 1], wide: onX(right[1]) - onX(right[0]) },
          })
        : []),
      ...lengthDrawn([onX(right[0]), second], [onX(right[1]), second], exact(right[1] - right[0])),
      ...lengthDrawn([aside, low], [aside, high], exact(deep[1] - deep[0])),
    ]),
  ];
}

/** The floor that a table stands on. */
export const floorDrawn = (from: Spot, to: Spot): readonly SheetMark[] =>
  marksOf('roof', [linesDrawn('ink', 0.5, [[from, to]])]);

/** The table from before its low edge, with how high both edges of its panels stand. */
export function frontDrawn(
  { boxes }: Pick<TableKind, 'boxes'>,
  place: ViewPlace,
  words: DrawingWords,
): readonly SheetMark[] {
  const { right, high } = panelsReach({ boxes });
  const put = (at: number, up: number): Spot => place.spot({ right: at, up });
  const seen = fromBefore(boxes);
  const { right: across } = seenExtent(seen, []);
  const ends = [put(across[0] - FLOOR_M, 0), put(across[1] + FLOOR_M, 0)] as const;
  const { exact } = words.steel;
  const sizes = [
    { x: ends[0][0] - 3, from: right[0], metres: high[0] },
    { x: ends[1][0] + 3, from: right[1], metres: high[1] },
  ];
  return [
    ...steelDrawn(seen, place.spot),
    ...floorDrawn(...ends),
    ...marksOf('size', [
      leadersDrawn(
        sizes.map(({ x, from, metres }) => [put(from, metres), [x, put(from, metres)[1]]]),
      ),
      ...sizes.flatMap(({ x, metres }) =>
        lengthDrawn([x, ends[0][1]], [x, put(0, metres)[1]], exact(metres)),
      ),
    ]),
  ];
}
