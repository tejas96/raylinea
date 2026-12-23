import type { SteelFault, SteelFaultKind, SteelRowFault } from './steel-checked';
import type { SteelSaidNote } from './steel-notes-said';

/**
 * The checker's marks as one note of the Structure step's card (`T-M05-005`, `E25`): the worst one with
 * its row, and how many more. A mark another note of the card says already is left to that note.
 */
export interface SteelMarked {
  readonly worst: SteelRowFault;
  /** The places marked besides the worst. */
  readonly more: number;
}

/** The leg a mark stands at, from 1 along its row; `null` where it names none. */
export const steelFaultLegOf = (fault: SteelRowFault): number | null =>
  fault.kind === 'foot' || fault.kind === 'end_hang' || fault.kind === 'anchor_edge'
    ? fault.line + 1
    : null;

/** How bad a mark is, the worst first: what hurts a person, then the roof, then the frame, then the work. */
const WORST: Readonly<Record<SteelRowFault['kind'], number>> = {
  head_room: 0,
  over_opening: 1,
  lid: 2,
  foot: 3,
  hold: 4,
  no_line: 5,
  span: 6,
  rafter_span: 7,
  end_hang: 8,
  rail_supports: 9,
  leg_short: 10,
  anchor_deep: 11,
  anchor_edge: 12,
  low_edge: 13,
  piece_long: 14,
};

/** The maker's notes that say what the checker marks, by the mark. */
const SAID_BY: Partial<Record<SteelFaultKind, string>> = {
  anchor_deep: 'anchor_deep',
  anchor_edge: 'anchor_edge',
  rail_supports: 'few_supports',
};

/** Whether a line of the maker's names this mark on its row already. */
const saidAlready = (fault: SteelRowFault, said: readonly SteelSaidNote[]): boolean =>
  said.some(
    (note) =>
      note.kind !== 'asked' &&
      note.say.kind === SAID_BY[fault.kind] &&
      note.rows.includes(fault.row + 1),
  );

/** How far past its rule a mark stands: of two of one kind, the farther is the worse. */
function pastOf(fault: SteelRowFault): number {
  if ('most' in fault) return fault.m - fault.most;
  // A height or a leg under its least: the lower, the worse.
  return 'm' in fault ? -fault.m : 0;
}

/** The worst mark no other note says, and how many more; `null` with none. */
export function steelMarkedOf(
  faults: readonly SteelFault[],
  said: readonly SteelSaidNote[],
): SteelMarked | null {
  const own = faults.filter(
    (fault): fault is SteelRowFault => 'row' in fault && !saidAlready(fault, said),
  );
  const [worst] = [...own].sort(
    (a, b) => WORST[a.kind] - WORST[b.kind] || pastOf(b) - pastOf(a) || a.row - b.row,
  );
  return worst === undefined ? null : { worst, more: own.length - 1 };
}
