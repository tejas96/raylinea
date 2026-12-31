import { cutMmOf } from './steel-cuts';
import type { SteelHole } from './steel-holes';
import { barKindOf, barSizeKey, type SizeKey, type SteelMade, sizeAt } from './steel-maker';
import type { SteelBarKind } from './steel-parts';

/**
 * The marks of the steel's pieces: a letter for the part, a number for its section and cut length — all the
 * saw needs — and, where pieces of one length have other holes, a small letter for the drill: P3a, P3b.
 * Pieces are alike where no hole stands more than a millimetre from its like, also with one of them turned
 * end for end; a leg is never turned, its foot is its first end.
 */

/** One kind of piece, and the bars that are cut and drilled so. */
export interface PieceMark {
  /** Its section and cut length: `P3`. */
  readonly number: string;
  /** With the letter of its holes, where one number has more than one: `P3a`. */
  readonly name: string;
  /** The parts it stands as, once each. */
  readonly kinds: readonly SteelBarKind[];
  readonly size: SizeKey;
  readonly cutMm: number;
  /** Its holes from its first end. */
  readonly holes: readonly SteelHole[];
  /** The bars it stands as, by their place in `made.bars`. */
  readonly bars: readonly number[];
}

/** The letter of each part's mark: leg, rafter, purlin, brace; the others their own; none for no mark. */
const LETTER: Readonly<Record<SteelBarKind, string>> = {
  leg: 'L',
  post: 'L',
  rafter: 'R',
  purlin: 'P',
  long: 'P',
  brace: 'B',
  cross: 'B',
  knee: 'B',
  rail: 'S',
  base: 'A',
  roof_rail: 'A',
  short_rail: 'A',
  under_rail: 'A',
  beam: 'E',
  rod: 'D',
  shield: '',
  cable: '',
};
const HOLE_LETTERS = 'abcdefghijklmnopqrstuvwxyz';
/** Two holes this near are one: a hole's place is rounded to the millimetre. */
const ALIKE_MM = 1;

/** The letters of the drill: a to z, then aa, ab. */
function holeLetters(k: number): string {
  const last = HOLE_LETTERS[k % HOLE_LETTERS.length] ?? '';
  return k < HOLE_LETTERS.length
    ? last
    : holeLetters(Math.floor(k / HOLE_LETTERS.length) - 1) + last;
}

/** What two holes must have in common beside their place. */
const makeOf = ({ side, mm, slot, drain, through, vent }: SteelHole): string =>
  [side, mm, slot?.join('x'), drain, through, vent].join('|');

const alikeHole = (p: SteelHole, q: SteelHole): boolean =>
  Math.abs(p.atMm - q.atMm) <= ALIKE_MM &&
  Math.abs(p.acrossMm - q.acrossMm) <= ALIKE_MM &&
  makeOf(p) === makeOf(q);

/** Whether each hole of one piece has its like on the other. */
function alikeHoles(some: readonly SteelHole[], others: readonly SteelHole[]): boolean {
  if (some.length !== others.length) return false;
  const left = [...others];
  return some.every((hole) => {
    const at = left.findIndex((other) => alikeHole(hole, other));
    if (at < 0) return false;
    left.splice(at, 1);
    return true;
  });
}

const TURNED = { top: 'under', under: 'top', web: 'web', face: 'face' } as const;

/**
 * A piece's holes seen with it turned end for end on its web: its top is then under. A hole through both walls
 * of a tube is said on its top either way.
 */
const turnedHoles = (holes: readonly SteelHole[], cutMm: number): SteelHole[] =>
  holes
    .map((hole) => ({
      ...hole,
      atMm: cutMm - hole.atMm,
      side: hole.through === true ? hole.side : TURNED[hole.side],
      acrossMm: hole.side === 'web' ? -hole.acrossMm || 0 : hole.acrossMm,
    }))
    .sort((p, q) => p.atMm - q.atMm || p.acrossMm - q.acrossMm);

/** Pieces of one section and one cut length: their holes, each kind once, with the bars that have them. */
interface Lengths {
  readonly letter: string;
  readonly size: SizeKey;
  readonly cutMm: number;
  readonly drilled: { readonly holes: readonly SteelHole[]; readonly bars: number[] }[];
  /** The holes seen before, to the millimetre, and which of `drilled` they are. */
  readonly seen: Map<string, number>;
}

/** Which of the drilled kinds a bar's holes are; a new one where they are like none. */
function drilledAs(lengths: Lengths, holes: readonly SteelHole[]): number {
  const { drilled, seen, cutMm, letter } = lengths;
  const sign = JSON.stringify(holes);
  const known = seen.get(sign);
  if (known !== undefined) return known;
  const ways = letter === LETTER.leg ? [holes] : [holes, turnedHoles(holes, cutMm)];
  const like = drilled.findIndex((one) => ways.some((way) => alikeHoles(one.holes, way)));
  const at = like < 0 ? drilled.push({ holes, bars: [] }) - 1 : like;
  seen.set(sign, at);
  return at;
}

const byLength = (p: Lengths, q: Lengths): number =>
  p.letter.localeCompare(q.letter) || p.size - q.size || q.cutMm - p.cutMm;

/**
 * Every mark of a steel with its bars: by letter, the longest of each section first, and of one number
 * the one with the most holes first. A bar with no section has none. `holes` by a bar's place in `made.bars`
 * (`steelHolesOf`).
 */
export function pieceMarksOf(
  made: SteelMade,
  holes: readonly (readonly SteelHole[])[],
): PieceMark[] {
  const groups = new Map<string, Lengths>();
  for (let i = 0; i < made.bars.count; i++) {
    const kind = barKindOf(made.bars.kind[i] as number);
    const letter = kind === null ? '' : LETTER[kind];
    const size = barSizeKey(made.bars, i);
    if (letter === '' || sizeAt(made, size) === undefined) continue;
    const cutMm = cutMmOf(made, i);
    const key = `${letter}|${size}|${cutMm}`;
    const lengths = groups.get(key) ?? { letter, size, cutMm, drilled: [], seen: new Map() };
    groups.set(key, lengths);
    lengths.drilled[drilledAs(lengths, holes[i] ?? [])]?.bars.push(i);
  }
  const numbered = new Map<string, number>();
  return [...groups.values()].sort(byLength).flatMap(({ letter, size, cutMm, drilled }) => {
    const n = (numbered.get(letter) ?? 0) + 1;
    numbered.set(letter, n);
    const number = `${letter}${n}`;
    const order = [...drilled].sort(
      (p, q) => q.holes.length - p.holes.length || q.bars.length - p.bars.length,
    );
    return order.map(
      (one, k): PieceMark => ({
        number,
        name: order.length > 1 ? `${number}${holeLetters(k)}` : number,
        kinds: [...new Set(one.bars.map((i) => barKindOf(made.bars.kind[i] as number)))].flatMap(
          (kind) => kind ?? [],
        ),
        ...{ size, cutMm, holes: one.holes, bars: one.bars },
      }),
    );
  });
}
