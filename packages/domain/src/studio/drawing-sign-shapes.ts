import type { DrawingInk, DrawingMark, Spot } from './drawing-marks';
import {
  boxDrawn,
  linesDrawn,
  type Room,
  roundDrawn,
  roundedBox,
  roundedCorners,
  shapesDrawn,
  wordsAmid,
} from './drawing-pen';

/** The signs on the plates of a site, each from plain shapes, so a sheet and a CAD file have the same. */

/** The triangle that warns of a shock. `size`: one of its sides. */
export function shockSign([x, y]: Spot, size: number): readonly DrawingMark[] {
  const at = ([right, down]: Spot): Spot => [x + right * size, y + down * size];
  const triangle: readonly Spot[] = [
    [0, -0.47],
    [0.5, 0.4],
    [-0.5, 0.4],
  ];
  const bolt: readonly Spot[] = [
    [0.06, -0.24],
    [-0.13, 0.09],
    [-0.01, 0.09],
    [-0.06, 0.33],
    [0.13, 0.01],
    [0.01, 0.01],
  ];
  return [
    shapesDrawn({ ink: 'ink', fill: 'shock', wide: size * 0.05 }, [triangle.map(at)]),
    shapesDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, [bolt.map(at)]),
  ];
}

/** A skull over two bones, in one ink. `high`: from its top to the foot of the bones. */
export function skullSign([x, y]: Spot, high: number, ink: DrawingInk): readonly DrawingMark[] {
  const at = (right: number, down: number): Spot => [x + right * high, y + down * high];
  const round = (of: DrawingInk, right: number, down: number, r: number) =>
    roundDrawn({ ink: of, fill: of, wide: 0 }, at(right, down), r * high);
  const bones = [1, -1].flatMap((side): readonly DrawingMark[] => [
    linesDrawn(ink, high * 0.075, [[at(-0.4 * side, 0.12), at(0.4 * side, 0.43)]]),
    ...[
      [-0.4, 0.08],
      [-0.44, 0.15],
      [0.4, 0.47],
      [0.44, 0.4],
    ].map(([right = 0, down = 0]) => round(ink, right * side, down, 0.055)),
  ]);
  const [left, top] = at(-0.15, 0.02);
  return [
    ...bones,
    // The bones pass behind it.
    round('paper', 0, -0.17, 0.33),
    boxDrawn(
      { ink: 'paper', fill: 'paper', wide: 0 },
      { x: left - high * 0.03, y: top, w: high * 0.36, h: high * 0.24 },
    ),
    round(ink, 0, -0.17, 0.3),
    roundedBox(
      { ink, fill: ink, wide: 0 },
      { x: left, y: top, w: high * 0.3, h: high * 0.21 },
      high * 0.04,
    ),
    round('paper', -0.115, -0.15, 0.078),
    round('paper', 0.115, -0.15, 0.078),
    shapesDrawn({ ink: 'paper', fill: 'paper', wide: 0 }, [
      [at(0, -0.07), at(0.045, 0.03), at(-0.045, 0.03)],
    ]),
    linesDrawn(
      'paper',
      high * 0.018,
      [-0.075, 0, 0.075].map((right) => [at(right, 0.1), at(right, 0.23)]),
    ),
  ];
}

/** The ring that tells a fire crew of solar panels. */
export const solarSign = (at: Spot, r: number): readonly DrawingMark[] => [
  roundDrawn({ ink: 'warn', fill: 'paper', wide: r * 0.2 }, at, r * 0.9),
  wordsAmid('PV', at, r * 0.88, { bold: true }),
];

/** How a plate is made: its line and its round corners. */
export const PLATE_LINE = 1.2;
const ROUND = 3;

/** A plate with a coloured head. `head`: how high that is. */
export const plateDrawn = (ink: DrawingInk, room: Room, head: number): readonly DrawingMark[] => [
  roundedBox({ ink, fill: 'paper', wide: PLATE_LINE }, room, ROUND),
  shapesDrawn({ ink, fill: ink, wide: PLATE_LINE }, [
    roundedCorners({ ...room, h: head }, ROUND, 'square'),
  ]),
];
