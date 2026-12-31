import type { DrawingInk, DrawingMark, Spot } from './drawing-marks';
import { boxDrawn, linesDrawn, type Room, roundDrawn, wordsAmid } from './drawing-pen';

/** The symbols of the electrical drawings, after IEC 60617; an engineer checks each. The power goes down a line. */

export const SYMBOL_LINE = 0.35;
const LINE = SYMBOL_LINE;
/** How high each stands on its line, mm. */
export const SYMBOL_H = {
  panel: 8,
  contact: 9,
  leak: 11.5,
  fuse: 8,
  /** From the joint on its line to the foot of its earth. */
  surge: 12.6,
  meter: 8,
  unit: 8,
} as const;

export const line = (lines: readonly (readonly Spot[])[], wide = LINE, ink: DrawingInk = 'ink') =>
  linesDrawn(ink, wide, lines);

/** A line down, from one height to another. */
export const wire = (x: number, from: number, to: number): DrawingMark =>
  line([
    [
      [x, from],
      [x, to],
    ],
  ]);

export const wireAcross = (y: number, from: number, to: number): DrawingMark =>
  line([
    [
      [from, y],
      [to, y],
    ],
  ]);

/** Where lines join. */
export const jointDot = (at: Spot): DrawingMark =>
  roundDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, at, 0.8);

/** Panels: a box with a V from its upper edge. */
export function panelSymbol([x, y]: Spot): readonly DrawingMark[] {
  const [w, h] = [11, SYMBOL_H.panel];
  return [
    boxDrawn({ ink: 'ink', fill: 'paper', wide: LINE }, { x: x - w / 2, y, w, h }),
    line([
      [
        [x - w / 2, y],
        [x, y + h * 0.42],
        [x + w / 2, y],
      ],
    ]),
  ];
}

/** Three bars, each shorter. `y`: where its line starts. */
export function earthSymbol([x, y]: Spot): readonly DrawingMark[] {
  const bars = [2.7, 1.7, 0.8].map((half, i): readonly Spot[] => {
    const at = y + 1.4 + i * 1.1;
    return [
      [x - half, at],
      [x + half, at],
    ];
  });
  return [
    line(
      [
        [
          [x, y],
          [x, y + 1.4],
        ],
        ...bars,
      ],
      LINE,
      'earth',
    ),
  ];
}

/** An SPD: a box with an arrow to its foot, then the earth. `y`: its upper edge. */
export function surgeSymbol([x, y]: Spot): readonly DrawingMark[] {
  const [w, h] = [3.6, 6.4];
  const foot = y + h - 1.4;
  return [
    boxDrawn({ ink: 'ink', wide: LINE }, { x: x - w / 2, y, w, h }),
    line([
      [
        [x, y],
        [x, foot - 0.4],
      ],
      [
        [x - 1, foot - 1.7],
        [x, foot - 0.4],
        [x + 1, foot - 1.7],
      ],
      [
        [x - 1.1, foot],
        [x + 1.1, foot],
      ],
      [
        [x, foot],
        [x, y + h],
      ],
    ]),
    ...earthSymbol([x, y + h]),
  ];
}

/** An SPD beside a line, from a joint on it. */
export function surgeBeside([x, y]: Spot, aside: number): readonly DrawingMark[] {
  const top = y + 2.4;
  return [
    jointDot([x, y]),
    line([
      [
        [x, y],
        [x + aside, y],
        [x + aside, top],
      ],
    ]),
    ...surgeSymbol([x + aside, top]),
  ];
}

export function meterSymbol([x, y]: Spot): readonly DrawingMark[] {
  const [w, h] = [11, SYMBOL_H.meter];
  return [
    boxDrawn({ ink: 'ink', fill: 'paper', wide: LINE }, { x: x - w / 2, y, w, h }),
    wireAcross(y + 2, x - w / 2, x + w / 2),
    wordsAmid('kWh', [x, y + 5.1], 3.2),
  ];
}

/** Direct current, or alternating, in a corner of a converter. */
const currentDrawn = (is: 'dc' | 'ac', [x, y]: Spot, size: number): readonly DrawingMark[] =>
  is === 'ac'
    ? [wordsAmid('~', [x, y], size * 2.4, { bold: true })]
    : [
        line([
          [
            [x - size / 2, y - 0.5],
            [x + size / 2, y - 0.5],
          ],
          [
            [x - size / 2, y + 0.5],
            [x + size / 2, y + 0.5],
          ],
        ]),
      ];

/** What turns one current into another: a box cut from corner to corner. */
export function converterSymbol(
  { x, y, w, h }: Room,
  from: 'dc' | 'ac',
  to: 'dc' | 'ac',
): readonly DrawingMark[] {
  const size = h * 0.24;
  return [
    boxDrawn({ ink: 'ink', fill: 'paper', wide: LINE }, { x, y, w, h }),
    line([
      [
        [x, y + h],
        [x + w, y],
      ],
    ]),
    ...currentDrawn(from, [x + w * 0.27, y + h * 0.26], size),
    ...currentDrawn(to, [x + w * 0.73, y + h * 0.76], size),
  ];
}

/** A battery, lying on a line that goes across: two cells, a long plate and a short one each. */
export const batterySymbol = ([x, y]: Spot): DrawingMark =>
  line(
    [
      [-2.4, 3],
      [-1, 1.5],
      [1, 3],
      [2.4, 1.5],
    ].map(([at = 0, half = 0]): readonly Spot[] => [
      [x + at, y - half],
      [x + at, y + half],
    ]),
  );

/** The street's own line: a small tower. `y`: its foot. */
export function gridSymbol([x, y]: Spot): readonly DrawingMark[] {
  const [half, high] = [4, 11];
  return [
    line([
      [
        [x - half, y],
        [x, y - high],
        [x + half, y],
      ],
      [
        [x - half, y - 6.6],
        [x + half, y - 6.6],
      ],
      [
        [x - half * 0.8, y - 8.6],
        [x + half * 0.8, y - 8.6],
      ],
      [
        [x - half, y],
        [x + half * 0.6, y - 4.4],
      ],
      [
        [x + half, y],
        [x - half * 0.6, y - 4.4],
      ],
    ]),
  ];
}

/** A generator set. */
export const generatorSymbol = (at: Spot): readonly DrawingMark[] => [
  roundDrawn({ ink: 'ink', fill: 'paper', wide: LINE }, at, 4),
  wordsAmid('G', at, 4.4, { bold: true }),
];

/** A line that stands for several: a stroke across it. */
export const strokeAcross = ([x, y]: Spot): DrawingMark =>
  line([
    [
      [x - 1.4, y + 1.4],
      [x + 1.4, y - 1.4],
    ],
  ]);

/** The number that a part has in its list. */
export function partBall([x, y]: Spot, number: number): readonly DrawingMark[] {
  return [
    roundDrawn({ ink: 'ink', fill: 'paper', wide: 0.3 }, [x, y], 2.5),
    wordsAmid(String(number), [x, y], number > 9 ? 2.9 : 3.4, { bold: true }),
  ];
}

/** The dashed line round what stands in one box. */
export const boardBox = (room: Room): DrawingMark =>
  linesDrawn(
    'soft',
    0.3,
    [
      [
        [room.x, room.y],
        [room.x + room.w, room.y],
        [room.x + room.w, room.y + room.h],
        [room.x, room.y + room.h],
        [room.x, room.y],
      ],
    ],
    true,
  );
