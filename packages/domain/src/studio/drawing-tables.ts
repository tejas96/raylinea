import { DRAWING_COLUMN } from './drawing-frame';
import { linesWithin, sizeWithin, wordsWide } from './drawing-letters';
import type { DrawingMark, DrawingPart, SheetMark, Spot } from './drawing-marks';
import {
  boxDrawn,
  CAPS,
  linesDrawn,
  marksOf,
  type Room,
  type WordsLook,
  wordsDrawn,
} from './drawing-pen';

/** The tables, the legend and the notes of a drawing, one under the other in a column. */

const HEAD_H = 7.4;
const FACT_H = 6.4;
const ROW_H = 5.7;
const LEGEND_H = 7.6;
const NOTE_H = 5.4;
const APART = 3;
const LETTERS = 3.7;
const SMALL = 3.4;
const NOTE = 3.5;
const PAD = 3;
const LINE = 0.3;
const THIN = 0.15;

/** The sum that a list says of its things. */
export const summed = <T>(items: readonly T[], of: (item: T) => number): number =>
  items.reduce((sum, item) => sum + of(item), 0);

/** A part of a column: how high it is, and its marks once its place is known. */
export interface Block {
  readonly h: number;
  readonly at: (room: Pick<Room, 'x' | 'y' | 'w'>) => readonly SheetMark[];
}

const blockOf = (
  of: DrawingPart,
  h: number,
  drawn: (room: Pick<Room, 'x' | 'y' | 'w'>) => readonly DrawingMark[],
): Block => ({ h, at: (room) => marksOf(of, drawn(room)) });

/** Letters whose middle is the middle of a row. */
const onRow = (y: number, h: number, size: number) => y + (h + size * CAPS) / 2;

const headOf = (title: string, { x, y, w }: Pick<Room, 'x' | 'y' | 'w'>): DrawingMark[] => [
  boxDrawn({ ink: 'ink', fill: 'head', wide: LINE }, { x, y, w, h: HEAD_H }),
  wordsDrawn(title, [x + PAD, onRow(y, HEAD_H, LETTERS)], sizeWithin(title, 4, w - PAD * 2), {
    bold: true,
  }),
];

const under = (y: number, { x, w }: Pick<Room, 'x' | 'w'>): DrawingMark =>
  linesDrawn('thin', THIN, [
    [
      [x, y],
      [x + w, y],
    ],
  ]);

/** What a thing is, and its value. */
export type Fact = readonly [name: string, value: string];

/** The smallest letters a value takes beside its name; one that needs smaller stands under it. */
const LEAST = 2.9;
const LINE_H = 4.9;

/** Names at the left, values at the right; a value too long for its row stands on lines under its name. */
export function factsBlock(title: string, facts: readonly Fact[]): Block {
  const wide = DRAWING_COLUMN.w - PAD * 2;
  const rows = facts.map(([name, value]) => {
    const named = sizeWithin(name, LETTERS, wide * 0.55);
    const left = wide - wordsWide(name, named) - (name === '' ? 0 : PAD);
    const size = sizeWithin(value, LETTERS, left);
    const lines = size < LEAST ? linesWithin(value, SMALL, wide) : [];
    return { name, value, named, size, lines, h: FACT_H + lines.length * LINE_H };
  });
  return blockOf('table', HEAD_H + rows.reduce((sum, { h }) => sum + h, 0), (room) => {
    let y = room.y + HEAD_H;
    return [
      ...headOf(title, room),
      ...rows.flatMap(({ name, value, named, size, lines, h }) => {
        const top = y;
        y += h;
        const base = onRow(top, FACT_H, LETTERS);
        return [
          ...(name === '' ? [] : [wordsDrawn(name, [room.x + PAD, base], named, { ink: 'soft' })]),
          ...(lines.length === 0
            ? [
                wordsDrawn(value, [room.x + room.w - PAD, base], size, {
                  ...{ from: 'end', bold: true },
                }),
              ]
            : lines.map((line, i) =>
                wordsDrawn(line, [room.x + PAD, base + (i + 1) * LINE_H], SMALL, { bold: true }),
              )),
          under(y, room),
        ];
      }),
    ];
  });
}

/** One column of a grid: its head, how much of the width it takes, and the side its words stand on. */
export interface GridColumn {
  readonly head: string;
  readonly share: number;
  readonly side: 'start' | 'end';
  readonly bold?: true;
}

/** What stands in a row; `warns`: something is missing there. */
export type GridCell = string | { readonly warns: string };

export interface Grid {
  readonly title: string;
  readonly columns: readonly GridColumn[];
  readonly rows: readonly (readonly GridCell[])[];
}

/** Facts as a list on a sheet of its own. */
export const pairsGrid = (title: string, rows: readonly Fact[]): Grid => ({
  title,
  columns: [
    { head: '', share: 1, side: 'start' },
    { head: '', share: 1.6, side: 'end', bold: true },
  ],
  rows,
});

/** How many rows of a grid stand in a height, under its two heads. */
export const gridRowsIn = (h: number): number =>
  Math.max(0, Math.floor((h - HEAD_H - ROW_H) / ROW_H));

/** A cell of a row from `at`, in a width; nothing for an empty one. */
function cellDrawn(
  cell: GridCell,
  { side, bold }: Pick<GridColumn, 'side' | 'bold'>,
  [x, y]: Spot,
  { wide, letters }: { readonly wide: number; readonly letters: number },
): readonly DrawingMark[] {
  const text = typeof cell === 'string' ? cell : cell.warns;
  if (text === '') return [];
  const look: WordsLook = typeof cell === 'string' ? { from: side } : { from: side, ink: 'warn' };
  const at: Spot = [side === 'start' ? x : x + wide, y];
  return [
    wordsDrawn(text, at, sizeWithin(text, letters, wide - 0.8), { ...look, ...(bold && { bold }) }),
  ];
}

/** `high`: a row of it. */
export function gridBlock({ title, columns, rows }: Grid, high = ROW_H): Block {
  const letters = Math.min(LETTERS, (SMALL * high) / ROW_H);
  const whole = columns.reduce((sum, { share }) => sum + share, 0);
  const row = (
    cells: readonly GridCell[],
    y: number,
    room: Pick<Room, 'x' | 'w'>,
    head: boolean,
  ) => {
    let x = room.x + PAD;
    return columns.flatMap(({ share, side, bold }, i) => {
      const wide = ((room.w - PAD * 2) * share) / whole;
      const from = x;
      x += wide;
      const look = { side, ...((head || bold) && { bold: true as const }) };
      return cellDrawn(cells[i] ?? '', look, [from, onRow(y, high, letters)], { wide, letters });
    });
  };
  const heads = columns.some(({ head }) => head !== '') ? [columns.map(({ head }) => head)] : [];
  return blockOf('table', HEAD_H + (heads.length + rows.length) * high, (room) => [
    ...headOf(title, room),
    ...[...heads, ...rows].flatMap((cells, i) => {
      const y = room.y + HEAD_H + i * high;
      return [...row(cells, y, room, i < heads.length), under(y + high, room)];
    }),
  ]);
}

/** One line of a legend: a small picture in a box of its own, and what it means. */
export interface LegendRow {
  readonly says: string;
  readonly drawn: (room: Room) => readonly DrawingMark[];
}

const PICTURE_W = 13;

/** `columns`: so many rows side by side. */
export const legendBlock = (title: string, rows: readonly LegendRow[], columns = 1): Block =>
  blockOf('legend', HEAD_H + Math.ceil(rows.length / columns) * LEGEND_H, (room) => [
    ...headOf(title, room),
    ...rows.flatMap(({ says, drawn }, i) => {
      const w = room.w / columns;
      const x = room.x + (i % columns) * w;
      const y = room.y + HEAD_H + Math.floor(i / columns) * LEGEND_H;
      const words: Spot = [x + PAD * 2 + PICTURE_W, onRow(y, LEGEND_H, LETTERS)];
      const wide = w - PICTURE_W - PAD * 3;
      return [
        ...drawn({ x: x + PAD, y: y + 1.4, w: PICTURE_W, h: LEGEND_H - 2.8 }),
        wordsDrawn(says, words, sizeWithin(says, LETTERS, wide)),
      ];
    }),
  ]);

/** One line under a title, for a list that has nothing in it. */
export const saidBlock = (title: string, said: string): Block =>
  blockOf('note', HEAD_H + NOTE_H + 1, (room) => [
    ...headOf(title, room),
    wordsDrawn(said, [room.x + PAD, onRow(room.y + HEAD_H + 0.5, NOTE_H, NOTE)], NOTE),
  ]);

/** Numbered notes, each on as many lines as it needs; `from`: so many of them stand in a block before it. */
export function notesBlock(title: string, notes: readonly string[], w: number, from = 0): Block {
  // A number of two figures needs more room before its words.
  const indent = from + notes.length < 10 ? 5 : 6;
  const lines = notes.flatMap((note, i) =>
    linesWithin(note, NOTE, w - PAD * 2 - indent).map((line, at) => ({
      line,
      number: at === 0 ? `${from + i + 1}.` : null,
    })),
  );
  return blockOf('note', HEAD_H + lines.length * NOTE_H + 1, (room) => [
    ...headOf(title, room),
    ...lines.flatMap(({ line, number }, i) => {
      const base = onRow(room.y + HEAD_H + i * NOTE_H + 0.5, NOTE_H, NOTE);
      return [
        ...(number === null ? [] : [wordsDrawn(number, [room.x + PAD, base], NOTE)]),
        wordsDrawn(line, [room.x + PAD + indent, base], NOTE),
      ];
    }),
  ]);
}

/** Blocks one under the other. */
export function stackOf(
  blocks: readonly Block[],
  { x, y, w }: Pick<Room, 'x' | 'y' | 'w'>,
): readonly SheetMark[] {
  let top = y;
  return blocks.flatMap((block) => {
    const marks = block.at({ x, y: top, w });
    top += block.h + APART;
    return marks;
  });
}

/** How high blocks stand one under the other. */
export const stackHigh = (blocks: readonly Block[]): number =>
  blocks.reduce((sum, { h }) => sum + h, 0) + Math.max(0, blocks.length - 1) * APART;
