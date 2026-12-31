import type { DrawingInk, DrawingMark, Spot } from './drawing-marks';
import { roundDrawn, roundedBox, wordsAmid } from './drawing-pen';
import type { HoleFor, HoleSaid } from './drawing-shop-words';
import { boltThrough } from './steel-bolt-fit';
import type { SteelHole } from './steel-holes';
import type { PieceMark } from './steel-piece-marks';

/** The kinds of holes of a steel, each with one letter that is the same on every sheet. */

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const FOR_ORDER: readonly HoleFor[] = ['bolt', 'drain', 'vent'];

const forOf = ({ drain, vent }: SteelHole): HoleFor => {
  if (vent === true) return 'vent';
  return drain === true ? 'drain' : 'bolt';
};

const saidOf = (hole: SteelHole): HoleSaid => {
  const { slot, mm, through } = hole;
  const round = slot === undefined;
  return {
    for: forOf(hole),
    mm: slot?.[0] ?? mm,
    longMm: slot?.[1] ?? null,
    bolt: round && forOf(hole) === 'bolt' ? boltThrough(mm) : null,
    through: through === true,
  };
};

const keyOf = (hole: SteelHole): string => {
  const { for: use, mm, longMm, through } = saidOf(hole);
  return [use, mm, longMm, through].join('|');
};

/** One kind of hole: its letter, and what it is. */
export interface HoleKind {
  readonly letter: string;
  readonly says: HoleSaid;
}
export type HoleKinds = ReadonlyMap<string, HoleKind>;

const byUse = (p: HoleSaid, q: HoleSaid): number =>
  FOR_ORDER.indexOf(p.for) - FOR_ORDER.indexOf(q.for) ||
  Number(q.longMm !== null) - Number(p.longMm !== null) ||
  q.mm - p.mm ||
  (q.longMm ?? 0) - (p.longMm ?? 0) ||
  Number(p.through) - Number(q.through);

/** Every kind of hole in some pieces: slots first, the widest first, then those for water and for the zinc. */
export function holeKindsOf(marks: readonly Pick<PieceMark, 'holes'>[]): HoleKinds {
  const kinds = new Map(
    marks.flatMap(({ holes }) => holes.map((hole) => [keyOf(hole), saidOf(hole)] as const)),
  );
  return new Map(
    [...kinds]
      .sort(([, p], [, q]) => byUse(p, q))
      .map(([key, says], i) => [key, { letter: LETTERS[i] ?? `${i + 1}`, says }]),
  );
}

/** The kind of a hole; its letter is empty where the kinds were not made of it. */
export const kindOfHole = (kinds: HoleKinds, hole: SteelHole): HoleKind =>
  kinds.get(keyOf(hole)) ?? { letter: '', says: saidOf(hole) };

/** Half a hole's height on the sheet; a slot is longer. */
const R = 2.05;
const SLOT_HALF = 3.2;
const LETTER = 2.8;

/** How far a drawn hole reaches along its piece from its middle, in millimetres of the sheet. */
export const holeHalf = ({ longMm }: HoleSaid): number => (longMm === null ? R : SLOT_HALF);

const inkOf = ({ for: use, longMm }: HoleSaid): DrawingInk => {
  if (use !== 'bolt') return 'guard';
  return longMm === null ? 'act' : 'ink';
};

/** A hole with its letter: round, or long for a slot. `size`: 1 as it is on a piece with room for it. */
export function holeDrawn({ letter, says }: HoleKind, [x, y]: Spot, size = 1): DrawingMark[] {
  const ink = inkOf(says);
  const look = { ink, fill: ink, wide: 0 } as const;
  const [half, r] = [holeHalf(says) * size, R * size];
  return [
    says.longMm === null
      ? roundDrawn(look, [x, y], r)
      : roundedBox(look, { x: x - half, y: y - r, w: half * 2, h: r * 2 }, r),
    wordsAmid(letter, [x, y], LETTER * size, { ink: 'paper', bold: true }),
  ];
}
