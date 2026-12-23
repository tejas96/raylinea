import type { StringSpan } from './wiring-lengths';

/**
 * How one inverter takes its part of a roof (`T-M05-006`): the part comes in pieces, one for each way the
 * panels look, and each piece gets inputs of its own. Strings on one input are equal, there are as few of
 * them as can be, and their lengths differ by one at most.
 */

/** The strings of one input: how many, and how long; none where it stays free. */
export interface InputCut {
  readonly strings: number;
  readonly length: number;
}

const FREE: InputCut = { strings: 0, length: 0 };

/** One piece of a roof cut into strings. */
interface PieceCut {
  /** Panels that go on no string. */
  readonly left: number;
  readonly strings: number;
  /** One for each input the piece was given. */
  readonly on: readonly InputCut[];
}

/** Gives strings to inputs in turn, one each, until all have one. */
function dealt(strings: number, rooms: readonly number[]): number[] {
  const on = rooms.map(() => 0);
  let rest = strings;
  while (rest > 0) {
    const before = rest;
    for (const [i, room] of rooms.entries()) {
      const has = on[i] ?? 0;
      if (rest === 0 || has >= room) continue;
      on[i] = has + 1;
      rest -= 1;
    }
    if (rest === before) break;
  }
  return on;
}

type Lengths = Pick<StringSpan, 'least' | 'most'>;

/** `panels` as this many strings; an input whose strings can all be one longer takes what is over. */
function cutAs(
  strings: number,
  panels: number,
  rooms: readonly number[],
  { least, most }: Lengths,
): PieceCut | null {
  const base = Math.min(most, Math.floor(panels / strings));
  if (base < least) return null;
  const on = dealt(strings, rooms);
  const lengths = on.map(() => base);
  let left = panels - base * strings;
  const fullest = [...on.keys()].sort((a, b) => (on[b] ?? 0) - (on[a] ?? 0));
  for (const i of base < most ? fullest : []) {
    const has = on[i] ?? 0;
    if (has === 0 || has > left) continue;
    lengths[i] = base + 1;
    left -= has;
  }
  const cut = on.map((has, i) => ({ strings: has, length: has === 0 ? 0 : (lengths[i] ?? base) }));
  return { left, strings, on: cut };
}

/** The best cut of one piece on some inputs: the fewest panels left out, then the fewest strings. */
function pieceCut(panels: number, rooms: readonly number[], lengths: Lengths): PieceCut {
  const most = rooms.reduce((sum, room) => sum + room, 0);
  let best: PieceCut = {
    left: panels,
    strings: 0,
    on: rooms.map(() => FREE),
  };
  for (let n = Math.max(1, Math.floor(panels / lengths.most)); n <= most; n++) {
    const cut = cutAs(n, panels, rooms, lengths);
    if (cut === null) break;
    if (cut.left < best.left) best = cut;
    if (cut.left === 0) break;
  }
  const full = most * lengths.most;
  if (best.strings > 0 || most === 0 || panels <= full) return best;
  const on = rooms.map((room) => ({ strings: room, length: lengths.most }));
  return { left: panels - full, strings: most, on };
}

/** Inputs that are the same for every panel here: which ones, and how many strings each takes by sort. */
export interface InputClass {
  readonly inputs: readonly number[];
  readonly rooms: readonly number[];
}

/** One piece of a box's part, by the sort of its panels. */
export interface SortedPiece {
  readonly sort: number;
  readonly panels: number;
}

/** What a box makes of one piece: its cut, and the class of each input it was given. */
export interface PieceOnBox extends PieceCut {
  readonly classes: readonly number[];
}

/** What a box makes of its part of the roof. */
export interface BoxFit {
  readonly pieces: readonly PieceOnBox[];
  readonly left: number;
  readonly strings: number;
  /** By how many panels its short strings miss half the longest length, all together. */
  readonly short: number;
}

/** What decides between two ways to cut. */
interface Sum {
  readonly left: number;
  readonly short: number;
  readonly strings: number;
}

const added = (a: Sum, b: Sum): Sum => ({
  left: a.left + b.left,
  short: a.short + b.short,
  strings: a.strings + b.strings,
});

/** The best of the pieces from one on, for a number of inputs still free. */
interface Rest extends Sum {
  readonly piece: PieceOnBox & { readonly short: number };
  readonly then: Rest | null;
}

/** Fewest panels left out, then the least of very short strings, then the fewest strings. */
const better = (a: Sum, b: Sum | null): boolean =>
  b === null || (a.left - b.left || a.short - b.short || a.strings - b.strings) < 0;

/** A cut, and by how many panels its strings miss half the longest length. */
const withShort = (cut: PieceCut, most: number) => ({
  ...cut,
  short: cut.on.reduce(
    (sum, { strings, length }) => sum + strings * Math.max(0, Math.ceil(most / 2) - length),
    0,
  ),
});

/** Every way to take some of each class of inputs. */
const waysToTake = (classes: readonly InputClass[]): readonly (readonly number[])[] =>
  classes.reduce<readonly (readonly number[])[]>(
    (ways, { inputs }) =>
      ways.flatMap((way) => Array.from({ length: inputs.length + 1 }, (_, n) => [...way, n])),
    [[]],
  );

/** What a box's fits are worked out with, and the pieces known so far. */
interface Fitting {
  readonly classes: readonly InputClass[];
  readonly spans: readonly (Lengths | null)[];
  readonly ways: readonly (readonly number[])[];
  readonly pieces: Map<string, Rest['piece']>;
}

/** A piece on some of each class of inputs. */
function pieceOn(
  { classes, spans, pieces }: Fitting,
  { sort, panels }: SortedPiece,
  way: readonly number[],
): Rest['piece'] {
  const key = `${sort}.${panels}/${way.join()}`;
  const held = pieces.get(key);
  if (held !== undefined) return held;
  const given = classes.flatMap((_, i) => Array<number>(way[i] ?? 0).fill(i));
  const rooms = given.map((i) => classes[i]?.rooms[sort] ?? 0);
  const span = spans[sort] ?? null;
  const piece =
    span === null
      ? { left: panels, strings: 0, short: 0, on: given.map(() => FREE), classes: given }
      : { ...withShort(pieceCut(panels, rooms, span), span.most), classes: given };
  pieces.set(key, piece);
  return piece;
}

/** The best way to take some of the inputs still free; the last piece takes all of them. */
function bestFrom(
  fitting: Fitting,
  piece: SortedPiece,
  free: readonly number[],
  after: ReadonlyMap<string, Rest> | null,
): Rest | null {
  const ways = after === null ? [free] : fitting.ways;
  let best: Rest | null = null;
  for (const way of ways) {
    if (way.some((n, i) => n > (free[i] ?? 0))) continue;
    const mine = pieceOn(fitting, piece, way);
    const then = after?.get(free.map((n, i) => n - (way[i] ?? 0)).join()) ?? null;
    const sum = then === null ? mine : added(mine, then);
    if (!better(sum, best)) continue;
    const { left, short, strings } = sum;
    best = { left, short, strings, piece: mine, then };
  }
  return best;
}

function fitOf(fitting: Fitting, list: readonly SortedPiece[]): BoxFit {
  const all = fitting.classes.map(({ inputs }) => inputs.length);
  let after: ReadonlyMap<string, Rest> | null = null;
  for (const [i, piece] of [...list.entries()].reverse()) {
    const now = new Map<string, Rest>();
    for (const free of i === 0 ? [all] : fitting.ways) {
      const best = bestFrom(fitting, piece, free, after);
      if (best !== null) now.set(free.join(), best);
    }
    after = now;
  }
  const top = after?.get(all.join()) ?? null;
  const pieces: PieceOnBox[] = [];
  for (let at = top; at !== null; at = at.then) pieces.push(at.piece);
  const { left = 0, strings = 0, short = 0 } = top ?? {};
  return { pieces, left, strings, short };
}

/**
 * How a box takes a part of the roof. The inputs are given out piece by piece, and the best rest is
 * worked out once for each number of inputs still free: exact, and quick for any number of pieces.
 */
export function boxFitter(
  classes: readonly InputClass[],
  spans: readonly (Lengths | null)[],
): (list: readonly SortedPiece[]) => BoxFit {
  const fitting: Fitting = { classes, spans, ways: waysToTake(classes), pieces: new Map() };
  const fits = new Map<string, BoxFit>();
  return (list) => {
    const key = list.map(({ sort, panels }) => `${sort}.${panels}`).join();
    const fit = fits.get(key) ?? fitOf(fitting, list);
    fits.set(key, fit);
    return fit;
  };
}
