import type { LinePart } from './drawing-electric';
import type { LineWords } from './drawing-electric-words';
import { sizeWithin } from './drawing-letters';
import { LINE_LETTERS as LETTERS, type LineRows, marksBrief } from './drawing-line-room';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { marksOf, wordsDrawn } from './drawing-pen';
import { partBall, strokeAcross, surgeBeside } from './drawing-symbols';

/** What every part of the single line diagram is drawn with: its numbers, its marks, the SPDs at its lines. */

/** What each part of the diagram is drawn with. */
export interface LineDrawing {
  readonly rows: LineRows;
  readonly words: LineWords;
  /** The number a part has in the list. */
  readonly numberOf: (part: LinePart | null) => number | null;
  /** The small part at the panels of some strings; `null`: there is none. */
  readonly optimiser: LinePart | null;
  /** What hangs where a string leaves its panels, for those with a long way. */
  readonly atPanels: LinePart;
  /** What each board holds, and the meter past a long way. */
  readonly acSurge: LinePart;
  /** With more than one inverter each says its number. */
  readonly numbered: boolean;
}

/** How far a branch stands off its line, and the number of its part from there. */
export const BRANCH_AT = 8;
const BALL_OFF = 5.4;
/** The number of a part at the left of its sign. */
export const BALL_LEFT = 8;

export const symbols = (marks: readonly DrawingMark[]) => marksOf('symbol', marks);
export const wires = (marks: readonly DrawingMark[]) => marksOf('cable', marks);

/** The numbers of some parts, side by side from the sign to the left. */
export const ballsDrawn = (
  parts: readonly (LinePart | null)[],
  [x, y]: Spot,
  { numberOf }: LineDrawing,
  step = -5.6,
): readonly SheetMark[] =>
  marksOf(
    'number',
    parts
      .flatMap((part) => numberOf(part) ?? [])
      .flatMap((number, i) => partBall([x + i * step, y], number)),
  );

/** An SPD at its place beside a line, with its number. */
export const surgeAt = (
  [x, y]: Spot,
  part: LinePart | null,
  drawing: LineDrawing,
): readonly SheetMark[] => [
  ...symbols(surgeBeside([x, y], BRANCH_AT)),
  ...ballsDrawn([part], [x + BRANCH_AT + BALL_OFF, y + 5.6], drawing),
];

/** The marks of the cables on a line, beside it; a stroke across a line that stands for several. */
export function cableTag(marks: readonly number[], [x, y]: Spot, wide = 24): readonly SheetMark[] {
  if (marks.length === 0) return [];
  const says = marksBrief(marks);
  return [
    ...marksOf('name', [
      wordsDrawn(says, [x + 1.8, y + 1.2], sizeWithin(says, LETTERS.beside, wide), { bold: true }),
    ]),
    ...(marks.length > 1 ? wires([strokeAcross([x, y])]) : []),
  ];
}

/** Words at the right of a sign. */
export const besideSign = (text: string, [x, y]: Spot, wide = 21): readonly SheetMark[] =>
  marksOf('name', [
    wordsDrawn(text, [x + 3.4, y + 1.2], sizeWithin(text, LETTERS.beside, wide), {}),
  ]);
