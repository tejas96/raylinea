import type { LineWords } from './drawing-electric-words';
import { LINE_LEVELS, type LineLevel } from './drawing-line-alike';
import { boardsDrawn } from './drawing-line-boards';
import type { LineDrawing } from './drawing-line-hand';
import {
  type GroupPlaced,
  type LineAir,
  linePlaced,
  lineRows,
  type SourcePlaced,
} from './drawing-line-room';
import { sourceDrawn } from './drawing-line-source';
import { type LineTail, tailDrawn, tailHigh, tailWide } from './drawing-line-tail';
import { lineTree, type Making } from './drawing-line-tree';
import type { SheetMark } from './drawing-marks';
import { marksAt, type Room } from './drawing-pen';

/** The single line diagram at its place on the sheet: how much of it stands once, and in which letters. */

export interface LineAsk
  extends Pick<LineDrawing, 'numberOf' | 'optimiser' | 'atPanels' | 'acSurge'> {
  readonly making: Making;
  readonly tail: LineTail;
  readonly words: LineWords;
}

/** The diagram and which room it took. */
export interface LineFitted<Place> {
  readonly marks: readonly SheetMark[];
  readonly place: Place;
  /** Whether some of its lines stand for several. */
  readonly together: boolean;
}

/** The most room up and down first; a string's own cable has its mark in it. */
const AIRS: readonly LineAir[] = [
  { tight: false, mark: 12 },
  { tight: false, mark: 10 },
  { tight: false, mark: 8 },
  { tight: false, mark: 6.4 },
  { tight: true, mark: 8 },
  { tight: true, mark: 5.6 },
];
const SPREADS = [1.7, 1.4, 1.2, 1] as const;
/** As small as the diagram may be drawn before more of it stands once. */
const SMALLEST = 0.78;
/** A small plant is drawn larger than its letters ask. */
const LARGEST = 1.2;

const middleOf = (groups: readonly GroupPlaced[]): number =>
  ((groups[0]?.x ?? 0) + (groups.at(-1)?.x ?? 0)) / 2;

/** A diagram in its own millimetres, and the share of them that a room takes. */
function laid({ making, tail, words }: LineAsk, level: LineLevel, room: Pick<Room, 'w' | 'h'>) {
  const tree = lineTree(making, level);
  const sides = tailWide(tail);
  const wideOf = (spread: number) => {
    const { groups, wide } = linePlaced(tree, words, spread);
    const x = middleOf(groups);
    const from = Math.max(0, sides.left - x);
    return { groups, x, from, wide: from + Math.max(wide, x + sides.right) };
  };
  const wides = SPREADS.map(wideOf);
  const across = wides.find(({ wide }) => wide <= room.w) ?? wideOf(1);
  const rows = AIRS.map((air) => lineRows(tree, tailHigh(tail), air));
  const [tightest] = rows.slice(-1);
  const down = rows.find(({ high }) => high <= room.h) ?? tightest;
  if (down === undefined) throw new Error('a diagram has rows');
  const scale = Math.min(LARGEST, room.w / across.wide, room.h / down.high);
  const count = tree.reduce((sum, { boards }) => sum + boards.length, 0);
  return { ...across, rows: down, scale, tree, count };
}

const sourcesOf = (groups: readonly GroupPlaced[]): readonly SourcePlaced[] =>
  groups.flatMap(({ boards }) => boards.flatMap(({ sources }) => sources));

/** The first room, with as much as possible on lines of its own, in which the diagram is still easy to read. */
export function lineFitted<Place extends Room>(
  ask: LineAsk,
  places: readonly [Place, ...Place[]],
): LineFitted<Place> {
  const tries = LINE_LEVELS.flatMap((level) =>
    places.map((place) => ({ place, ...laid(ask, level, place) })),
  );
  const [first = undefined] = [
    ...tries.filter(({ scale }) => scale >= SMALLEST),
    ...[...tries].sort((a, b) => b.scale - a.scale),
  ];
  if (first === undefined) throw new Error('a diagram has a room');
  const { place, groups, x, from, wide, rows, scale } = first;
  const { numberOf, optimiser, atPanels, acSurge, words, tail, making } = ask;
  const drawing: LineDrawing = {
    ...{ rows, words, numberOf, optimiser, atPanels, acSurge },
    numbered: making.parts.boxes.length > 1,
  };
  const sources = sourcesOf(groups);
  const marks = [
    ...sources.flatMap((source) => sourceDrawn(source, drawing)),
    ...boardsDrawn(groups, drawing),
    ...tailDrawn(tail, groups, x, drawing),
  ];
  const left = place.x + (place.w - wide * scale) / 2 + from * scale;
  return {
    place,
    marks: marksAt(marks, { x: left, y: place.y, scale }),
    together:
      sources.some(
        ({ source }) =>
          source.nths.length > 1 || source.strings.some(({ nths }) => nths.length > 1),
      ) || groups.some(({ boards }) => boards.some(({ board }) => board.many > 1)),
  };
}
