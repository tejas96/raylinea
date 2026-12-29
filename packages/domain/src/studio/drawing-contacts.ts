import type { DrawingMark, Spot } from './drawing-marks';
import { boxDrawn, linesDrawn, roundDrawn } from './drawing-pen';
import { SYMBOL_LINE as LINE, line, SYMBOL_H, wire } from './drawing-symbols';

/** The signs of what opens a line: isolators, breakers, what opens on a leak, and fuses. */

const FINE = 0.2;
const FIXED = 2.2;
const PIVOT = 6.8;
const LEVER = 3.2;

/** An open contact on its line: under a bar an isolator, under a cross a breaker. */
export function contactSymbol(
  [x, y]: Spot,
  is: 'isolator' | 'breaker',
  h: number = SYMBOL_H.contact,
): readonly DrawingMark[] {
  const top = y + FIXED;
  const arm = 1.3;
  const head: readonly (readonly Spot[])[] =
    is === 'isolator'
      ? [
          [
            [x - 1.7, top],
            [x + 1.7, top],
          ],
        ]
      : [
          [
            [x - arm, top - arm],
            [x + arm, top + arm],
          ],
          [
            [x + arm, top - arm],
            [x - arm, top + arm],
          ],
        ];
  return [
    wire(x, y, top),
    line([
      ...head,
      [
        [x - LEVER, top + 0.5],
        [x, y + PIVOT],
      ],
    ]),
    wire(x, y + PIVOT, y + h),
  ];
}

/** The same on a line that goes across, from its left end. */
export function contactAcross([x, y]: Spot): readonly DrawingMark[] {
  const [bar, pivot] = [x + FIXED, x + PIVOT];
  return [
    line([
      [
        [x, y],
        [bar, y],
      ],
      [
        [bar, y - 1.7],
        [bar, y + 1.7],
      ],
      [
        [bar + 0.5, y - LEVER],
        [pivot, y],
      ],
      [
        [pivot, y],
        [x + SYMBOL_H.contact, y],
      ],
    ]),
  ];
}

/** The middle of a contact's lever: where a link to its neighbour, or to a ring, holds it. */
const leverAt = ([x, y]: Spot): Spot => [x - LEVER / 2, y + (FIXED + 0.5 + PIVOT) / 2];

/** The contacts of one switch: they open together. */
export const contactsLinked = (first: Spot, last: Spot): DrawingMark =>
  linesDrawn('ink', FINE, [[leverAt(first), leverAt(last)]], true);

/** What opens on a leak to earth: a contact that the ring round its line opens. */
export function leakSymbol([x, y]: Spot, relay: boolean): readonly DrawingMark[] {
  const ring = y + 8.7;
  const lever = leverAt([x, y]);
  const beside = x - 5;
  return [
    ...contactSymbol([x, y], 'isolator', SYMBOL_H.leak),
    roundDrawn({ ink: 'ink', wide: LINE }, [x, ring], 1.6),
    linesDrawn(
      'ink',
      FINE,
      [[[x - 1.6, ring], [beside, ring], [beside, lever[1]], lever] as const],
      true,
    ),
    ...(relay
      ? [
          boxDrawn(
            { ink: 'ink', fill: 'paper', wide: FINE },
            { x: beside - 1.5, y: ring - 1.5, w: 3, h: 3 },
          ),
        ]
      : []),
  ];
}

export function fuseSymbol([x, y]: Spot): readonly DrawingMark[] {
  return [
    wire(x, y, y + SYMBOL_H.fuse),
    boxDrawn({ ink: 'ink', wide: LINE }, { x: x - 1.3, y: y + 1.5, w: 2.6, h: 5 }),
  ];
}
