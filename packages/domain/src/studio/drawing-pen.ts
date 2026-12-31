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

/** A line's places one after the other: right, down, right, down. */
export const flat = (line: readonly Spot[]): readonly number[] =>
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
export interface ShapeLook {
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

/** So many short lines make the quarter of a circle at a corner. */
const CORNER_STEPS = 5;

/** The outline of a room with round corners; `foot`: at its foot they are square. */
export function roundedCorners(
  { x, y, w, h }: Room,
  r: number,
  foot: 'round' | 'square' = 'round',
): readonly Spot[] {
  const [right, low] = [x + w, y + h];
  const quarter = ([cx, cy]: Spot, from: number): readonly Spot[] =>
    Array.from({ length: CORNER_STEPS + 1 }, (_, i): Spot => {
      const turn = ((from + i / CORNER_STEPS) * Math.PI) / 2;
      return [cx + r * Math.cos(turn), cy + r * Math.sin(turn)];
    });
  return [
    ...quarter([x + r, y + r], 2),
    ...quarter([right - r, y + r], 3),
    ...(foot === 'square'
      ? ([
          [right, low],
          [x, low],
        ] as const)
      : [...quarter([right - r, low - r], 0), ...quarter([x + r, low - r], 1)]),
  ];
}

export const roundedBox = (look: ShapeLook, room: Room, r: number): DrawnLine =>
  shapesDrawn(look, [roundedCorners(room, r)]);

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

/** Marks drawn from a corner of their own, at their place on the sheet and as large as `scale` says. */
export function marksAt<Mark extends DrawingMark>(
  marks: readonly Mark[],
  { x, y, scale }: Pick<Room, 'x' | 'y'> & { readonly scale: number },
): readonly Mark[] {
  const spot = ([right, down]: Spot): Spot => [mm(x + right * scale), mm(y + down * scale)];
  const placed = (mark: DrawingMark): DrawingMark => {
    if (mark.is === 'words') return { ...mark, at: spot(mark.at), size: mm(mark.size * scale) };
    const wide = mm(mark.wide * scale);
    if (mark.is === 'round') return { ...mark, wide, at: spot(mark.at), r: mm(mark.r * scale) };
    if (mark.is === 'logo')
      return { ...mark, wide, at: spot(mark.at), high: mm(mark.high * scale) };
    const at = mark.at.map((line) =>
      line.map((each, i) => mm((i % 2 === 0 ? x : y) + each * scale)),
    );
    return { ...mark, wide, at };
  };
  // Each mark stays of its own kind: only its places and its sizes are new.
  return marks.map((mark) => placed(mark) as Mark);
}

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
