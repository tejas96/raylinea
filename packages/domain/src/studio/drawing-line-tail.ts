import { contactAcross, contactSymbol } from './drawing-contacts';
import type { LinePart } from './drawing-electric';
import { linesWithin, sizeWithin } from './drawing-letters';
import {
  BALL_LEFT,
  ballsDrawn,
  type LineDrawing,
  surgeAt,
  symbols,
  wires,
} from './drawing-line-hand';
import { type GroupPlaced, LINE_LETTERS as LETTERS } from './drawing-line-room';
import type { SheetMark } from './drawing-marks';
import { boxDrawn, linesDrawn, marksOf, wordsAmid, wordsDrawn } from './drawing-pen';
import {
  generatorSymbol,
  gridSymbol,
  jointDot,
  meterSymbol,
  SYMBOL_H,
  wire,
  wireAcross,
} from './drawing-symbols';

/** The foot of the single line diagram: from the last board to the house and the street. */

export type CasePart = Extract<LinePart, { readonly is: 'case' }>;

export interface LineTail {
  /** `null`: the site has no grid. */
  readonly grid: { readonly volts: number | null; readonly meter: LinePart } | null;
  /** An SPD at the meter, past a long way to it. */
  readonly surge: LinePart | null;
  readonly cases: readonly CasePart[];
  readonly diesel: boolean;
  /** The plant is too large for the street's low voltage: a transformer stands on its way. */
  readonly transformer: boolean;
}

/** What stands beside the last way: the net meter and the street, then the house with its generator. */
const LEFT = { alone: 68, backup: 80 } as const;
const HOUSE = { off: 13, w: 34, h: 13 } as const;
const GENERATOR = 16;
const TRANSFORMER_H = 11;
const SURGE_H = SYMBOL_H.surge + 3;
const METER_H = SYMBOL_H.meter + 2.5;
const JOINT_H = 5;
/** The words under the street and its meter. */
const UNDER_H = 9;

/** How wide the foot is at each side of the last way. */
export const tailWide = (tail: LineTail) => {
  const { grid, diesel } = tail;
  const { backup } = inLine(tail);
  const generator = diesel ? GENERATOR : 0;
  return grid === null
    ? { left: HOUSE.w / 2 + 1, right: HOUSE.w / 2 + generator + 1 }
    : {
        left: backup === undefined ? LEFT.alone : LEFT.backup,
        right: HOUSE.off + HOUSE.w + generator,
      };
};

const inLine = ({ cases }: LineTail) => ({
  meter: cases.find(({ kind }) => kind === 'solar_meter'),
  lock: cases.find(({ kind }) => kind === 'lock_switch'),
  backup: cases.find(({ kind }) => kind === 'backup'),
  controller: cases.find(({ kind }) => kind === 'controller'),
});

/** How high it stands. */
export function tailHigh(tail: LineTail): number {
  const { meter, lock } = inLine(tail);
  const has = (is: boolean, h: number) => (is ? h : 0);
  return (
    has(tail.transformer, TRANSFORMER_H + 3) +
    has(tail.surge !== null, SURGE_H) +
    has(meter !== undefined, METER_H) +
    has(lock !== undefined, SYMBOL_H.contact) +
    JOINT_H +
    (tail.grid === null ? HOUSE.h : UNDER_H)
  );
}

function houseDrawn(
  [x, y]: readonly [number, number],
  diesel: boolean,
  { words }: LineDrawing,
): readonly SheetMark[] {
  const right = x + HOUSE.w;
  return [
    ...symbols([
      boxDrawn(
        { ink: 'ink', fill: 'paper', wide: 0.35 },
        { x, y: y - HOUSE.h / 2, w: HOUSE.w, h: HOUSE.h },
      ),
      ...(diesel ? generatorSymbol([right + 11, y]) : []),
    ]),
    ...(diesel ? wires([wireAcross(y, right, right + 7)]) : []),
    ...marksOf('name', [
      wordsAmid(words.house, [x + HOUSE.w / 2, y], sizeWithin(words.house, 3.7, HOUSE.w - 3), {
        bold: true,
      }),
      ...(diesel
        ? [wordsAmid(words.diesel, [right + 11, y + 6.6], sizeWithin(words.diesel, 3.2, 15))]
        : []),
    ]),
  ];
}

/** From where solar joins to the street, at the left. */
function streetDrawn(
  tail: LineTail,
  grid: NonNullable<LineTail['grid']>,
  [x, y]: readonly [number, number],
  drawing: LineDrawing,
): readonly SheetMark[] {
  const { words } = drawing;
  const { backup, controller } = inLine(tail);
  const contact = x - 28;
  const meter = backup === undefined ? x - 37 : x - 50;
  const tower = meter - 20;
  const reads = { x: x - 32, y: y - 20, w: 20, h: 7 };
  const under = (text: string, at: number, wide: number) =>
    wordsAmid(text, [at, y + 7.2], sizeWithin(text, LETTERS.beside, wide));
  return [
    ...wires(
      backup === undefined
        ? [wireAcross(y, tower + 2, x)]
        : [wireAcross(y, tower + 2, contact), wireAcross(y, contact + SYMBOL_H.contact, x)],
    ),
    ...symbols([
      ...gridSymbol([tower, y + 4.4]),
      ...meterSymbol([meter, y - SYMBOL_H.meter / 2]),
      ...(backup === undefined ? [] : contactAcross([contact, y])),
    ]),
    ...ballsDrawn([grid.meter], [meter, y - 7.2], drawing),
    ...ballsDrawn([backup ?? null], [contact + 4.5, y - 6.6], drawing),
    ...marksOf('name', [
      under(words.grid(tail.transformer ? null : grid.volts), tower, 20),
      under(words.netMeter, meter, 17),
      ...(backup === undefined ? [] : [under(words.case('backup'), contact + 4.5, 32)]),
    ]),
    ...(controller === undefined
      ? []
      : [
          ...marksOf('cable', [
            linesDrawn(
              'ink',
              0.2,
              [
                [
                  [reads.x + 3, reads.y + reads.h],
                  [reads.x + 3, y],
                ],
              ],
              true,
            ),
          ]),
          ...symbols([boxDrawn({ ink: 'ink', fill: 'paper', wide: 0.35 }, reads)]),
          ...marksOf(
            'name',
            linesWithin(words.case('controller'), LETTERS.small, reads.w - 1.5, 2).map(
              (text, i, all) =>
                wordsAmid(
                  text,
                  [reads.x + reads.w / 2, reads.y + reads.h / 2 + (i - (all.length - 1) / 2) * 3.1],
                  sizeWithin(text, LETTERS.small, reads.w - 1.5),
                ),
            ),
          ),
          ...ballsDrawn([controller], [reads.x - 3.4, reads.y + reads.h / 2], drawing),
        ]),
  ];
}

/** What stands on the last way itself, one under the other. */
function onLastWay(
  tail: LineTail,
  [x, from]: readonly [number, number],
  drawing: LineDrawing,
): { readonly marks: readonly SheetMark[]; readonly y: number } {
  const { words } = drawing;
  const { meter, lock } = inLine(tail);
  const marks: SheetMark[] = [];
  let y = from;
  const says = (part: CasePart, at: number) =>
    marksOf('name', [
      wordsDrawn(
        words.case(part.kind),
        [x + 8, at + 1.2],
        sizeWithin(words.case(part.kind), LETTERS.beside, 40),
      ),
    ]);
  if (tail.surge !== null) {
    marks.push(...wires([wire(x, y, y + SURGE_H)]), ...surgeAt([x, y + 1.5], tail.surge, drawing));
    y += SURGE_H;
  }
  if (meter !== undefined) {
    marks.push(...wires([wire(x, y, y + METER_H)]), ...symbols(meterSymbol([x, y])));
    marks.push(...ballsDrawn([meter], [x - 9.4, y + 4], drawing), ...says(meter, y + 4));
    y += METER_H;
  }
  if (lock !== undefined) {
    marks.push(...symbols(contactSymbol([x, y], 'isolator')));
    marks.push(
      ...ballsDrawn([lock], [x - BALL_LEFT - 1.4, y + 4.4], drawing),
      ...says(lock, y + 4.4),
    );
    y += SYMBOL_H.contact;
  }
  return { marks, y };
}

/** Where the plant leaves the street's low voltage: what stands there is an engineer's own drawing. */
function transformerDrawn(
  groups: readonly GroupPlaced[],
  [x, y]: readonly [number, number],
  { words }: LineDrawing,
): readonly SheetMark[] {
  const xs = groups.flatMap(({ main, boards, x: at }) =>
    main !== null
      ? [at]
      : boards.flatMap((board) =>
          board.board.stands ? [board.x] : board.sources.map((source) => source.x),
        ),
  );
  const [left, right] = [Math.min(x, ...xs) - 32, Math.max(x, ...xs) + 32];
  const w = right - left;
  return [
    ...symbols([
      boxDrawn({ ink: 'ink', fill: 'paper', wide: 0.35 }, { x: left, y, w, h: TRANSFORMER_H }),
    ]),
    ...marksOf('name', [
      wordsAmid(
        words.highVoltage,
        [x, y + TRANSFORMER_H / 2],
        sizeWithin(words.highVoltage, 3.7, w - 4),
        { bold: true },
      ),
    ]),
    ...wires([wire(x, y + TRANSFORMER_H, y + TRANSFORMER_H + 3)]),
  ];
}

/** Everything under the last board. `x`: where the last way goes down. */
export function tailDrawn(
  tail: LineTail,
  groups: readonly GroupPlaced[],
  x: number,
  drawing: LineDrawing,
): readonly SheetMark[] {
  const from = drawing.rows.last;
  const start = tail.transformer ? from + TRANSFORMER_H + 3 : from;
  const way = onLastWay(tail, [x, start], drawing);
  const joint = way.y + JOINT_H;
  const top = tail.transformer ? transformerDrawn(groups, [x, from], drawing) : [];
  if (tail.grid === null) {
    return [
      ...top,
      ...way.marks,
      ...wires([wire(x, way.y, joint)]),
      ...houseDrawn([x - HOUSE.w / 2, joint + HOUSE.h / 2], tail.diesel, drawing),
    ];
  }
  return [
    ...top,
    ...way.marks,
    ...wires([wire(x, way.y, joint), wireAcross(joint, x, x + HOUSE.off), jointDot([x, joint])]),
    ...streetDrawn(tail, tail.grid, [x, joint], drawing),
    ...houseDrawn([x + HOUSE.off, joint], tail.diesel, drawing),
  ];
}
