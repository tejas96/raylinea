import { contactSymbol } from './drawing-contacts';
import { linesWithin, sizeWithin } from './drawing-letters';
import {
  BALL_LEFT,
  ballsDrawn,
  besideSign,
  type LineDrawing,
  surgeAt,
  symbols,
  wires,
} from './drawing-line-hand';
import {
  INVERTER_H,
  LINE_LETTERS as LETTERS,
  marksBrief,
  numbersBrief,
  type SourcePlaced,
} from './drawing-line-room';
import { stringsDrawn, waysIn } from './drawing-line-strings';
import type { SheetMark } from './drawing-marks';
import { boxDrawn, linesDrawn, marksOf, wordsAmid } from './drawing-pen';
import {
  batterySymbol,
  converterSymbol,
  earthSymbol,
  SYMBOL_H,
  wire,
  wireAcross,
} from './drawing-symbols';

/** What feeds an ACDB: inverters with their strings and batteries, lines of small ones, a battery on that side. */

/** The battery on an inverter's own port, at its left. */
function batteryDrawn({ source, box }: SourcePlaced, drawing: LineDrawing): readonly SheetMark[] {
  const { made } = source;
  if (made?.battery == null) return [];
  const y = drawing.rows.inverter + 14;
  const cells = box.left - 18;
  const { batteryFuse: fuse } = made;
  return [
    ...wires([wireAcross(y, cells + 2.4, box.left)]),
    ...symbols([
      batterySymbol([cells, y]),
      ...(fuse === null
        ? []
        : [boxDrawn({ ink: 'ink', wide: 0.35 }, { x: box.left - 9, y: y - 1.3, w: 5, h: 2.6 })]),
    ]),
    ...ballsDrawn([made.battery], [cells, y - 6.4], drawing),
    ...ballsDrawn([fuse], [box.left - 6.5, y - 4.8], drawing),
    ...marksOf('name', [
      wordsAmid(marksBrief(source.batteryMarks), [box.left - 7, y + 3.4], LETTERS.beside, {
        bold: true,
      }),
    ]),
  ];
}

/** The way of its data, for an inverter alone. */
function internetDrawn(
  { box }: SourcePlaced,
  y: number,
  { words }: LineDrawing,
): readonly SheetMark[] {
  const at = box.left + 5;
  return marksOf('name', [
    linesDrawn('soft', 0.2, [
      [
        [at, y],
        [at, y + 4.5],
      ],
    ]),
    wordsAmid(words.internet, [at, y + 8], LETTERS.small, { ink: 'soft' }),
  ]);
}

/** The box of an inverter with its make, its kW, its inputs and its earth. */
function boxDrawnOf(placed: SourcePlaced, drawing: LineDrawing): readonly SheetMark[] {
  const { source, box, lines } = placed;
  const { rows, words } = drawing;
  const part = source.made?.inverter ?? source.itself;
  if (part === null || source.is === 'line') return [];
  const y = rows.inverter;
  const [w, foot] = [box.right - box.left, y + INVERTER_H];
  const icon = { x: box.left + 2.5, y: y + 6.6, w: 11, h: 11 };
  const inputs = new Map<number, number[]>();
  for (const { strings, x } of lines)
    if (strings.input !== null)
      inputs.set(strings.input, [...(inputs.get(strings.input) ?? []), x]);
  const [name, rating] = words.made(part);
  const room = w - 18;
  const { nths } = source;
  const says = [
    ...(nths.length === 0 || !drawing.numbered
      ? []
      : [{ text: words.inverters(numbersBrief(nths), nths.length), bold: false }]),
    ...linesWithin(name, LETTERS.beside, room, 2).map((text) => ({ text, bold: true })),
    { text: rating, bold: true },
  ].filter(({ text }) => text !== '');
  const STEP = 4.2;
  const top = y + 12.2 - ((says.length - 1) * STEP) / 2;
  return [
    ...symbols([
      boxDrawn({ ink: 'ink', fill: 'paper', wide: 0.5 }, { x: box.left, y, w, h: INVERTER_H }),
      ...(source.is === 'battery'
        ? [batterySymbol([box.left + 8, y + 12])]
        : converterSymbol(icon, 'dc', 'ac')),
    ]),
    ...marksOf('name', [
      ...[...inputs].map(([input, at]) =>
        wordsAmid(
          words.input(input),
          [at.reduce((sum, x) => sum + x, 0) / at.length, y + 2.9],
          LETTERS.small,
          { ink: 'soft' },
        ),
      ),
      ...says.map(({ text, bold }, i) =>
        wordsAmid(
          text,
          [box.left + 15 + room / 2, top + i * STEP],
          sizeWithin(text, LETTERS.beside, room),
          bold ? { bold } : { ink: 'soft' },
        ),
      ),
    ]),
    ...ballsDrawn([part], [box.right + 4.4, y + 4], drawing),
    ...marksOf('earth', [
      linesDrawn('earth', 0.35, [
        [
          [box.right, y + 12],
          [box.right + 5, y + 12],
        ],
      ]),
      ...earthSymbol([box.right + 5, y + 12]),
    ]),
    ...wires([wire(placed.x, foot, rows.beside)]),
    ...(source.is === 'box' && !drawing.numbered ? internetDrawn(placed, foot, drawing) : []),
  ];
}

/** What stands beside an inverter on its AC side. */
function besideDrawn({ source, x }: SourcePlaced, drawing: LineDrawing): readonly SheetMark[] {
  const { rows, words } = drawing;
  const { made } = source;
  const isolator = made?.acIsolator ?? null;
  const surge = made?.acSurge ?? null;
  const under = isolator === null ? rows.beside : rows.beside + SYMBOL_H.contact;
  return [
    ...(isolator === null
      ? []
      : [
          ...symbols(contactSymbol([x, rows.beside], 'isolator')),
          ...ballsDrawn([isolator], [x - BALL_LEFT, rows.beside + 4.4], drawing),
          ...(surge !== null && rows.tight
            ? []
            : besideSign(words.beside(isolator), [x, rows.beside + 4.4])),
        ]),
    ...(surge === null ? [] : surgeAt([x, rows.tight ? rows.beside : under], surge, drawing)),
    ...wires([wire(x, under, rows.feeds)]),
  ];
}

/** Everything of one source, from its panels down to its way into the ACDB. */
export const sourceDrawn = (placed: SourcePlaced, drawing: LineDrawing): readonly SheetMark[] => {
  const { rows } = drawing;
  const { lines, source } = placed;
  const strings = lines.flatMap((line) => stringsDrawn(placed, line, drawing));
  // A line of small inverters goes from its panels to the ACDB with nothing on its way.
  if (source.is === 'line')
    return [...strings, ...wires(lines.map(({ x }) => wire(x, rows.strings, rows.feeds)))];
  return [
    ...strings,
    ...waysIn(placed, drawing),
    ...batteryDrawn(placed, drawing),
    ...boxDrawnOf(placed, drawing),
    ...besideDrawn(placed, drawing),
  ];
};
