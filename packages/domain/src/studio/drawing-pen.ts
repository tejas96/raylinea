import type {
  DrawingInk,
  DrawingMark,
  DrawingPart,
  DrawnLine,
  DrawnRound,
  DrawnWords,
  SheetMark,
  Spot,
} from './drawing-marks';

/** The hand that puts marks on a sheet. */

/** Marks as a sheet holds them, all of one part of it. */
export const marksOf = (of: DrawingPart, marks: readonly DrawingMark[]): readonly SheetMark[] =>
  marks.map((mark) => ({ of, ...mark }));

const THOUSANDTHS = 1000;
/** A place on the sheet, to the thousandth of a millimetre. */
export const mm = (value: number): number => Math.round(value * THOUSANDTHS) / THOUSANDTHS + 0;

const flat = (line: readonly Spot[]): readonly number[] =>
  line.flatMap(([right, down]) => [mm(right), mm(down)]);

export const linesDrawn = (
  ink: DrawingInk,
  wide: number,
  lines: readonly (readonly Spot[])[],
  dashed = false,
): DrawnLine => ({
  ...{ is: 'line', ink, wide, at: lines.map(flat) },
  ...(dashed ? { dashed: true as const } : {}),
});

/** How a shape is drawn: a maker names only the inks there are. */
interface ShapeLook {
  readonly ink: DrawingInk;
  readonly fill?: DrawingInk;
  readonly wide: number;
}

/** Closed shapes, all of one look: a hundred panels are one mark. */
export const shapesDrawn = (
  { ink, fill, wide }: ShapeLook,
  rings: readonly (readonly Spot[])[],
): DrawnLine => ({
  ...{ is: 'line', ink, wide, closed: true, at: rings.map(flat) },
  ...(fill === undefined ? {} : { fill }),
});

export interface Room {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const cornersOf = ({ x, y, w, h }: Room): readonly Spot[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

export const boxDrawn = (look: ShapeLook, room: Room): DrawnLine =>
  shapesDrawn(look, [cornersOf(room)]);

export const roundDrawn = (look: ShapeLook, [right, down]: Spot, r: number): DrawnRound => ({
  is: 'round',
  ...look,
  at: [mm(right), mm(down)],
  r: mm(r),
});

export interface WordsLook
  extends Partial<Pick<DrawnWords, 'from' | 'bold' | 'serif' | 'turnDeg'>> {
  readonly ink?: DrawingInk;
}

export const wordsDrawn = (
  text: string,
  [right, down]: Spot,
  size: number,
  { ink = 'ink', from = 'start', ...look }: WordsLook = {},
): DrawnWords => ({ is: 'words', ink, text, at: [mm(right), mm(down)], size, from, ...look });

/** How far the letters of a line stand up from it, as a share of their size. */
export const CAPS = 0.71;

/** Words in the middle of a place, up and down too. */
export const wordsAmid = (
  text: string,
  [right, down]: Spot,
  size: number,
  look: WordsLook = {},
): DrawingMark =>
  wordsDrawn(text, [right, down + (size * CAPS) / 2], size, { from: 'middle', ...look });
