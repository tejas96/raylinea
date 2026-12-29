import type { LineWords } from './drawing-electric-words';
import { wordsWide } from './drawing-letters';
import type { BoardAt, GroupAt, SourceAt, StringsAt } from './drawing-line-alike';
import { numbersSaid } from './drawing-plan';
import { SYMBOL_H } from './drawing-symbols';

/** Where each part of the single line diagram stands on the paper, in millimetres from its own top left corner. */

export interface LinePlaced {
  readonly strings: StringsAt;
  readonly x: number;
}

export interface SourcePlaced {
  readonly source: SourceAt;
  /** The box of the inverter, or of what stands in its place. */
  readonly box: { readonly left: number; readonly right: number };
  readonly lines: readonly LinePlaced[];
  /** Where its power goes down. */
  readonly x: number;
  readonly right: number;
}

export interface BoardPlaced {
  readonly board: BoardAt;
  readonly right: number;
  readonly x: number;
  readonly sources: readonly SourcePlaced[];
}

export interface GroupPlaced {
  readonly main: GroupAt['main'];
  readonly right: number;
  readonly x: number;
  readonly boards: readonly BoardPlaced[];
}

/** Letters over a string, and beside a part. */
export const LINE_LETTERS = { head: 3.7, under: 3.2, beside: 3.5, small: 2.9 } as const;

const LINE_LEAST = 17;
/** With a DC box: its SPD hangs between two strings. */
const LINE_BOXED = 21;
/** What a branch to an SPD takes at the right of its line. */
const BRANCH = 17;
const BOX_LEAST = 52;
/** A line of small inverters, with the words beside its breaker. */
const LINE_ALONE = 34;
const COMBINER_WIDE = 40;
const EARTH = 9;
const BATTERY = 27;
const BETWEEN = 6;
/** Numbers as a person reads them: a few runs, else the first and the last. */
export function numbersBrief(numbers: readonly number[], runs = 3): string {
  const all = numbersSaid(numbers);
  return all.split(', ').length > runs ? `${Math.min(...numbers)} … ${Math.max(...numbers)}` : all;
}

/** Cables by their marks: `W1`, `W1–W15`, and `W1 … W40` where they are more runs than `runs`. */
export const marksBrief = (marks: readonly number[], runs = 1): string =>
  numbersBrief(marks, runs).replace(/\d+/g, 'W$&');

/** What is written over some strings. */
export function stringsHead(
  source: SourceAt,
  { nths, panels }: StringsAt,
  words: LineWords,
): readonly [string, string] {
  const says = source.is === 'line' ? words.lines : words.strings;
  return [says(numbersBrief(nths), nths.length), words.panels(nths.length, panels)];
}

function lineWide(source: SourceAt, strings: StringsAt, words: LineWords): number {
  const [head, under] = stringsHead(source, strings, words);
  const said = Math.max(wordsWide(head, LINE_LETTERS.head), wordsWide(under, LINE_LETTERS.under));
  const least = source.made?.isolator == null ? LINE_LEAST : LINE_BOXED;
  return Math.max(said + 3, strings.combinerParts.length === 0 ? least : COMBINER_WIDE);
}

const branches = ({ first, atPanels }: StringsAt, { made }: SourceAt): boolean =>
  atPanels || (first && made?.surge != null);

function sourcePlaced(
  source: SourceAt,
  from: number,
  words: LineWords,
  spread: number,
): SourcePlaced {
  const left = from + (source.made?.battery == null ? 0 : BATTERY);
  const wides = source.strings.map((strings) => lineWide(source, strings, words) * spread);
  const last = source.strings.at(-1);
  const tail =
    last !== undefined && branches(last, source)
      ? Math.max(0, BRANCH - (wides.at(-1) ?? 0) / 2)
      : 0;
  const needs = wides.reduce((sum, wide) => sum + wide, 0) + tail;
  const wide = Math.max(source.is === 'line' ? LINE_ALONE : BOX_LEAST, needs);
  // Strings stand amid their box, but as far to the left as the SPD of the last one asks.
  let x = left + Math.min((wide - needs + tail) / 2, wide - needs);
  const lines = source.strings.map((strings, i): LinePlaced => {
    const at = x + (wides[i] ?? 0) / 2;
    x += wides[i] ?? 0;
    return { strings, x: at };
  });
  const box = { left, right: left + wide };
  return { source, box, lines, x: left + wide / 2, right: box.right + EARTH };
}

const middle = (items: readonly { readonly x: number }[]): number =>
  ((items[0]?.x ?? 0) + (items.at(-1)?.x ?? 0)) / 2;

/** The diagram from its left edge, its strings `spread` times as far apart as they need. */
export function linePlaced(
  groups: readonly GroupAt[],
  words: LineWords,
  spread = 1,
): { readonly groups: readonly GroupPlaced[]; readonly wide: number } {
  let x = 0;
  const placed = groups.map(({ main, boards }): GroupPlaced => {
    const drawn = boards.map((board): BoardPlaced => {
      const sources = board.sources.map((source) => {
        const at = sourcePlaced(source, x, words, spread);
        x = at.right + BETWEEN;
        return at;
      });
      const right = x - BETWEEN;
      x += BETWEEN / 2;
      return { board, right, x: middle(sources), sources };
    });
    x += BETWEEN;
    return {
      main,
      right: drawn.at(-1)?.right ?? x,
      x: middle(drawn),
      boards: drawn,
    };
  });
  return { groups: placed, wide: placed.at(-1)?.right ?? 0 };
}

/** The rows of a diagram: how far down each starts. */
export interface LineRows {
  /** With less room up and down: one panel for each string, and an SPD beside what follows it. */
  readonly tight: boolean;
  readonly panels: number;
  readonly under: number;
  readonly strings: number;
  readonly dcdb: number;
  readonly door: number;
  readonly inverter: number;
  readonly beside: number;
  readonly feeds: number;
  readonly board: number;
  readonly leaves: number;
  readonly main: number;
  readonly last: number;
  readonly high: number;
}

/** The parts of a board one under the other, from its upper edge. */
export interface BoardRows {
  readonly contact: number;
  readonly bus: number;
  readonly out: number;
  readonly leak: number;
  readonly surge: number;
  readonly high: number;
}

const HEAD_H = 9;
export const INVERTER_H = 21;
export const NAME_H = 5.5;
const SURGE = SYMBOL_H.surge + 1;
/** What a combiner's own cables take over it. */
const INTO_COMBINER = 5.6;
export const COMBINER_H = 27;
export const PANELS_APART = 4;

/** Whether a board has a bus: more than one thing feeds it. */
export const boardJoins = ({ sources, outs }: Pick<BoardAt, 'sources' | 'outs'>): boolean =>
  sources.length > 1 || outs.length > 0;

/** What a board of the grid's side holds: a bus where more than one feeds it. */
export function boardRows(
  boards: readonly Pick<BoardAt, 'outs' | 'leaks'>[],
  many: boolean,
  tight: boolean,
): BoardRows {
  const any = (has: boolean, h: number) => (has ? h : 0);
  const contact = NAME_H;
  const bus = contact + SYMBOL_H.contact;
  const out = bus + any(many, 2.5);
  const leak =
    out +
    any(
      boards.some(({ outs }) => outs.length > 0),
      SYMBOL_H.contact,
    );
  const guarded = boards.some(({ leaks }) => leaks.length > 0);
  const surge = tight ? leak : leak + any(guarded, SYMBOL_H.leak);
  const high = Math.max(leak + any(guarded, SYMBOL_H.leak), surge + SURGE) + 1.5;
  return { contact, bus, out, leak, surge, high };
}

/** What stands under the panels of a line, before its cable starts. */
const underH = (source: SourceAt, strings: StringsAt): number =>
  (strings.optimised ? SYMBOL_H.unit : 0) +
  (source.is === 'line' ? SYMBOL_H.unit + 1.5 : 0) +
  (strings.atPanels ? SURGE : 0) +
  (strings.combinerParts.length === 0 ? 0 : INTO_COMBINER + COMBINER_H);

const most = (values: readonly number[]): number => Math.max(0, ...values);

/** What stands under an inverter, beside it: its AC isolator, then its SPD. */
function besideH({ made }: SourceAt, tight: boolean): number {
  const [contact, surge] = [
    made?.acIsolator == null ? 0 : SYMBOL_H.contact,
    made?.acSurge == null ? 0 : SURGE,
  ];
  return tight ? Math.max(contact, surge) : contact + surge;
}

/** What stands before an inverter: its DC box, then the isolator where the cable enters the house. */
function beforeBox(sources: readonly SourceAt[], tight: boolean) {
  const has = (part: 'isolator' | 'fuse' | 'door') =>
    sources.some(({ made }) => made != null && made[part] !== null);
  const own = tight ? SURGE : SYMBOL_H.contact + SURGE;
  return {
    box: has('isolator') ? NAME_H + (has('fuse') ? SYMBOL_H.fuse : 0) + own + 1 : 0,
    door: has('door') ? SYMBOL_H.contact : 0,
  };
}

/** How much room a diagram has up and down: `mark`: what a cable takes between two of its parts. */
export interface LineAir {
  readonly tight: boolean;
  readonly mark: number;
}

/** How far down each row stands. */
export function lineRows(
  groups: readonly GroupAt[],
  tailH: number,
  { tight, mark }: LineAir,
): LineRows {
  const boards = groups.flatMap((group) => group.boards);
  const sources = boards.flatMap((board) => board.sources);
  const lines = sources.flatMap((source) =>
    source.strings.map((strings) => underH(source, strings)),
  );
  const dc = beforeBox(sources, tight);
  const stands = boards.some((board) => board.stands);
  const many = boards.some(boardJoins);
  const mains = groups.flatMap(({ main }) => main ?? []);
  const at = { y: 0 };
  const next = (h: number): number => {
    at.y += h;
    return at.y;
  };
  const strung = lines.length > 0;
  const panels = next(strung ? HEAD_H : 0);
  const under = next(strung ? SYMBOL_H.panel * (tight ? 1 : 2) + (tight ? 0 : PANELS_APART) : 0);
  const strings = next(most(lines));
  const dcdb = next(strung ? mark : 0);
  const door = next(dc.box);
  const inverter = next(dc.door + (dc.box > 0 ? mark / 2 : 0));
  const beside = next(sources.some(({ is }) => is !== 'line') ? INVERTER_H : 0);
  const feeds = next(most(sources.map((source) => besideH(source, tight))));
  const board = next(mark);
  const leaves = next(stands ? boardRows(boards, many, tight).high : 0);
  const main = next(mark);
  const last = next(mains.length > 0 ? boardRows(mains, true, tight).high + mark : 0);
  const high = next(tailH);
  return {
    ...{ tight, panels, under, strings, dcdb, door, inverter, beside, feeds, board, leaves },
    ...{ main, last, high },
  };
}
