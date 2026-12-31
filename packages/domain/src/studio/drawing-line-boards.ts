import { contactSymbol, leakSymbol } from './drawing-contacts';
import type { LinePart } from './drawing-electric';
import { sizeWithin, wordsWide } from './drawing-letters';
import {
  BALL_LEFT,
  ballsDrawn,
  besideSign,
  cableTag,
  type LineDrawing,
  surgeAt,
  symbols,
  wires,
} from './drawing-line-hand';
import {
  type BoardPlaced,
  boardJoins,
  boardRows,
  type GroupPlaced,
  LINE_LETTERS as LETTERS,
  numbersBrief,
} from './drawing-line-room';
import type { SheetMark } from './drawing-marks';
import { marksOf, wordsDrawn } from './drawing-pen';
import { boardBox, jointDot, SYMBOL_H, wire, wireAcross } from './drawing-symbols';

/** The boards of the single line diagram: the ACDBs that inverters feed, and the main ones that those feed. */

/** One way into a board: where it comes down, and the breaker it meets there. */
interface FeedAt {
  readonly x: number;
  readonly breakers: readonly LinePart[];
}

interface BoardDrawn {
  readonly title: string;
  readonly y: number;
  readonly feeds: readonly FeedAt[];
  /** Where its power goes on. */
  readonly x: number;
  readonly outs: readonly LinePart[];
  readonly leaks: readonly LinePart[];
  readonly rows: ReturnType<typeof boardRows>;
}

/** What is written beside a sign, where it is one part; more than one stand in the list alone. */
const besideOne = (
  parts: readonly LinePart[],
  at: readonly [number, number],
  { words }: LineDrawing,
): readonly SheetMark[] => {
  const [part] = parts;
  return part === undefined || parts.length > 1 ? [] : besideSign(words.beside(part), at);
};

function boardDrawn(board: BoardDrawn, drawing: LineDrawing): readonly SheetMark[] {
  const { title, y, feeds, x, outs, leaks, rows } = board;
  const xs = [...feeds.map((feed) => feed.x), x];
  const [left, right] = [Math.min(...xs) - 14, Math.max(...xs) + 26];
  const at = (row: number) => y + row;
  const { contact, bus, out, leak, surge, high } = rows;
  const past = leaks.length > 0 ? leak + SYMBOL_H.leak : leak;
  // The name stands before the first way in, or after it where it is long.
  const first = Math.min(...xs);
  const name =
    wordsWide(title, LETTERS.beside) <= first - left - 3 ? { x: left, w: 13 } : { x: first, w: 22 };
  return [
    ...marksOf('board', [boardBox({ x: left, y, w: right - left, h: high })]),
    ...marksOf('name', [
      wordsDrawn(title, [name.x + 1.8, y + 4], sizeWithin(title, LETTERS.beside, name.w), {
        bold: true,
      }),
    ]),
    ...feeds.flatMap((feed) => [
      ...wires([wire(feed.x, y, at(contact))]),
      ...symbols(contactSymbol([feed.x, at(contact)], 'breaker')),
      ...ballsDrawn(feed.breakers, [feed.x - BALL_LEFT, at(contact) + 4.4], drawing),
      ...besideOne(feed.breakers, [feed.x, at(contact) + 4.4], drawing),
    ]),
    ...(feeds.length > 1
      ? wires([wireAcross(at(bus), Math.min(...xs), Math.max(...xs)), jointDot([x, at(bus)])])
      : []),
    ...wires([wire(x, at(bus), at(out))]),
    ...(outs.length === 0
      ? wires([wire(x, at(out), at(leak))])
      : [
          ...symbols(contactSymbol([x, at(out)], 'breaker')),
          ...ballsDrawn(outs, [x - BALL_LEFT, at(out) + 4.4], drawing),
          ...besideOne(outs, [x, at(out) + 4.4], drawing),
        ]),
    ...(leaks.length === 0
      ? []
      : [
          ...symbols(
            leakSymbol(
              [x, at(leak)],
              leaks.some((part) => part.is === 'leak' && part.guard === 'relay'),
            ),
          ),
          ...ballsDrawn(leaks, [x - BALL_LEFT - 1, at(leak) + 3.6], drawing),
          ...(surge === leak ? [] : besideOne(leaks, [x, at(leak) + 4.4], drawing)),
        ]),
    ...wires([wire(x, at(past), at(high))]),
    ...surgeAt([x, at(surge) + (surge === leak ? 1.4 : 0)], drawing.acSurge, drawing),
  ];
}

const named = (nths: readonly number[]): string | null =>
  nths.length === 0 ? null : numbersBrief(nths);

/** The ways into an ACDB, the board, and the cable it leaves by. */
function boardAt(
  { board, x, sources }: BoardPlaced,
  ends: number,
  drawing: LineDrawing,
  rows: ReturnType<typeof boardRows>,
): readonly SheetMark[] {
  const { rows: at, words } = drawing;
  const y = board.stands ? at.board : ends;
  return [
    ...sources.flatMap((source) => [
      ...wires([wire(source.x, at.feeds, y)]),
      ...cableTag(source.source.marks, [source.x, (at.feeds + at.board) / 2]),
    ]),
    ...(board.stands
      ? [
          ...boardDrawn(
            {
              ...{ title: words.acBox(named(board.nths)), y: at.board, x, rows },
              feeds: sources.map((source) => ({
                x: source.x,
                breakers: source.source.breaker === null ? [] : [source.source.breaker],
              })),
              ...{ outs: board.outs, leaks: board.leaks },
            },
            drawing,
          ),
          ...wires([wire(x, at.board + rows.high, ends)]),
          ...cableTag(board.marks, [x, (at.leaves + at.main) / 2]),
        ]
      : []),
  ];
}

/** The ACDBs with their main ones, down to where the last way starts. */
export function boardsDrawn(
  groups: readonly GroupPlaced[],
  drawing: LineDrawing,
): readonly SheetMark[] {
  const { rows, words } = drawing;
  const boards = groups.flatMap((group) => group.boards).map(({ board }) => board);
  const inBoards = boardRows(boards, boards.some(boardJoins), rows.tight);
  const mains = groups.flatMap(({ main }) => main ?? []);
  const inMains = boardRows(mains, true, rows.tight);
  return groups.flatMap(({ main, boards: placed, x }) => [
    ...placed.flatMap((board) =>
      boardAt(board, main === null ? rows.last : rows.main, drawing, inBoards),
    ),
    ...(main === null
      ? []
      : [
          ...boardDrawn(
            {
              ...{ title: words.mainBox(named(main.nths)), y: rows.main, x, rows: inMains },
              feeds: placed.map((one) => ({ x: one.x, breakers: one.board.breakers })),
              ...{ outs: main.outs, leaks: main.leaks },
            },
            drawing,
          ),
          ...wires([wire(x, rows.main + inMains.high, rows.last)]),
          ...cableTag(main.marks, [x, (rows.main + inMains.high + rows.last) / 2]),
        ]),
  ]);
}
