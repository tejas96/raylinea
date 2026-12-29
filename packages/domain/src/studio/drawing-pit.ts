import type { WiringMarketFacts } from '../format/wiring-facts';
import { headingDrawn } from './drawing-heading';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import {
  boxDrawn,
  linesDrawn,
  marksOf,
  type Room,
  roundDrawn,
  wordsAmid,
  wordsDrawn,
} from './drawing-pen';
import { leadersDrawn, lengthWays } from './drawing-sizes';
import type { DrawingWords } from './drawing-words';

/** What the earth begins and ends at: the sign of an LA, the sign of a pit, and a pit cut open. */

export const LA_R = 1.9;
export const laSign = (at: Spot): DrawingMark =>
  roundDrawn({ ink: 'ink', fill: 'sun', wide: 0.35 }, at, LA_R);

const HALF = 2.7;

/** The room its sign takes. */
export const pitRoom = ([x, y]: Spot): Room => ({
  ...{ x: x - HALF, y: y - HALF },
  ...{ w: HALF * 2, h: HALF * 2 },
});

export const pitSign = (number: number, at: Spot): readonly DrawingMark[] => [
  boxDrawn({ ink: 'earth', fill: 'paper', wide: 0.55 }, pitRoom(at)),
  wordsAmid(`${number}`, at, 3.6, { bold: true, ink: 'earth' }),
];

/** How high the picture of a pit stands, with its heading. */
export const PIT_H = 90;

/** One pit, cut open: what goes into the ground, not to scale. */
export function pitCutOpen(
  { electrodeLongM }: Pick<WiringMarketFacts['earth'], 'electrodeLongM'>,
  { x, y }: Pick<Room, 'x' | 'y'>,
  { electric, lengthUnit }: DrawingWords,
): readonly SheetMark[] {
  const { open } = electric.build.earth;
  const ground = y + 28;
  const middle = x + 38;
  const foot = ground + 50;
  const [head, words] = [ground + 3, x + 64];
  const named: readonly (readonly [says: string, from: Spot, down: number])[] = [
    [open.cover, [middle + 9, ground - 0.4], ground + 9],
    [open.electrode, [middle + 0.8, ground + 26], ground + 28],
    [open.fill, [middle + 4, ground + 40], ground + 42],
  ];
  return [
    ...headingDrawn(open.title, open.under, { x, y, w: 92 }),
    ...marksOf('earth', [
      boxDrawn({ ink: 'head', fill: 'head', wide: 0 }, { x: x + 12, y: ground, w: 48, h: 56 }),
      boxDrawn(
        { ink: 'soft', fill: 'thing', wide: 0.3 },
        { x: middle - 4, y: ground + 7, w: 8, h: 45 },
      ),
      ...[middle - 10, middle + 7.5].map((left) =>
        boxDrawn({ ink: 'ink', fill: 'floor', wide: 0.3 }, { x: left, y: ground, w: 2.5, h: 12 }),
      ),
      boxDrawn({ ink: 'ink', fill: 'sun', wide: 0.3 }, { x: middle - 0.8, y: head, w: 1.6, h: 47 }),
      boxDrawn(
        { ink: 'ink', fill: 'floor', wide: 0.3 },
        { x: middle - 10, y: ground - 1.6, w: 20, h: 2.4 },
      ),
      linesDrawn('ink', 0.6, [
        [
          [x + 8, ground],
          [middle - 10, ground],
        ],
        [
          [middle + 10, ground],
          [x + 64, ground],
        ],
      ]),
      linesDrawn('earth', 0.8, [
        [
          [middle, head + 2],
          [middle + 5, head + 2],
          [middle + 5, ground - 6],
          [words - 1, ground - 6],
        ],
      ]),
    ]),
    ...marksOf('size', [
      leadersDrawn(
        [head, foot].map((at) => [
          [middle - 1, at],
          [x + 5, at],
        ]),
      ),
      ...(lengthWays({
        ...{ from: [x + 5, foot], to: [x + 5, head] },
        says: lengthUnit(electrodeLongM),
      })[0] ?? []),
    ]),
    ...marksOf('name', [
      wordsDrawn(open.cable, [words, ground - 4.8], 3.5, { ink: 'earth' }),
      ...named.flatMap(([says, from, down]) => [
        linesDrawn('ink', 0.2, [[from, [words - 1, down]]]),
        wordsDrawn(says, [words, down + 1.2], 3.5),
      ]),
    ]),
  ];
}
