import type { DrawingInk, DrawingMark, Spot } from './drawing-marks';
import {
  boxDrawn,
  linesDrawn,
  marksAt,
  type Room,
  roundedBox,
  shapesDrawn,
  wordsAmid,
} from './drawing-pen';
import { converterSymbol, gridSymbol } from './drawing-symbols';

/** The pictures of the customer's page: each stands in the middle of its box. */

export const PICTURE_BOX = { w: 48, h: 52 } as const;

export type ClientPicture = 'panels' | 'inverter' | 'meter' | 'house' | 'grid' | 'battery';

const LINE = 0.5;

const panels = ([x, y]: Spot): readonly DrawingMark[] =>
  Array.from({ length: 12 }, (_, i) =>
    boxDrawn(
      { ink: 'panel', fill: 'glass', wide: 0.4 },
      { x: x - 19 + (i % 4) * 9.6, y: y - 17.5 + Math.floor(i / 4) * 12, w: 9, h: 11 },
    ),
  );

/** Its case, with the sign of the single line diagram on it. */
const inverter = ([x, y]: Spot): readonly DrawingMark[] => [
  roundedBox({ ink: 'ink', fill: 'head', wide: LINE }, { x: x - 15, y: y - 17, w: 30, h: 34 }, 2),
  ...converterSymbol({ x: x - 10, y: y - 11, w: 20, h: 22 }, 'dc', 'ac'),
];

const meter = ([x, y]: Spot): readonly DrawingMark[] => [
  roundedBox({ ink: 'ink', fill: 'head', wide: LINE }, { x: x - 13, y: y - 13, w: 26, h: 26 }, 2),
  wordsAmid('kWh', [x, y], 7, { bold: true }),
];

const house = ([x, y]: Spot): readonly DrawingMark[] => [
  shapesDrawn({ ink: 'ink', fill: 'head', wide: LINE }, [
    [
      [x - 14, y + 15],
      [x - 14, y - 3],
      [x, y - 16],
      [x + 14, y - 3],
      [x + 14, y + 15],
    ],
  ]),
  boxDrawn({ ink: 'ink', fill: 'paper', wide: LINE }, { x: x - 4, y: y + 3, w: 8, h: 12 }),
];

const GRID_TIMES = 2.6;
const grid = ([x, y]: Spot): readonly DrawingMark[] =>
  marksAt(gridSymbol([0, 0]), { x, y: y + 14, scale: GRID_TIMES });

const battery = ([x, y]: Spot): readonly DrawingMark[] => [
  boxDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, { x: x - 4, y: y - 11.5, w: 8, h: 2.5 }),
  roundedBox({ ink: 'ink', fill: 'head', wide: LINE }, { x: x - 10, y: y - 9, w: 20, h: 21 }, 2),
  linesDrawn('ink', 0.9, [
    [
      [x - 3, y - 3.5],
      [x + 3, y - 3.5],
    ],
    [
      [x, y - 6.5],
      [x, y - 0.5],
    ],
    [
      [x - 3, y + 6.5],
      [x + 3, y + 6.5],
    ],
  ]),
];

const PICTURES: Readonly<Record<ClientPicture, (amid: Spot) => readonly DrawingMark[]>> = {
  ...{ panels, inverter, meter, house, grid, battery },
};

/** A box with its picture. */
export const pictureDrawn = (picture: ClientPicture, box: Room): readonly DrawingMark[] => [
  roundedBox({ ink: 'ink', fill: 'paper', wide: 0.6 }, box, 3),
  ...PICTURES[picture]([box.x + box.w / 2, box.y + box.h / 2]),
];

const ARROW = 1.1;
const HEAD = { long: 4, half: 2.2 };

/** An arrow from one place to another, along the sheet or up it; `both`: a head at each end. */
export function arrowDrawn(
  ink: DrawingInk,
  from: Spot,
  to: Spot,
  both = false,
): readonly DrawingMark[] {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const way: Spot = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const on = ([x, y]: Spot, along: number, aside: number): Spot => [
    x + way[0] * along - way[1] * aside,
    y + way[1] * along + way[0] * aside,
  ];
  const head = (tip: Spot, back: number): readonly Spot[] => [
    tip,
    on(tip, back, HEAD.half),
    on(tip, back, -HEAD.half),
  ];
  const { long: deep } = HEAD;
  return [
    linesDrawn(ink, ARROW, [[both ? on(from, deep, 0) : from, on(to, -deep, 0)]]),
    shapesDrawn({ ink, fill: ink, wide: 0 }, [
      head(to, -deep),
      ...(both ? [head(from, deep)] : []),
    ]),
  ];
}
