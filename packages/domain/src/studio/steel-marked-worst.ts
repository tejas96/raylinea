import {
  STEEL_FAULTS_NOTED,
  type SteelFault,
  type SteelFaultKind,
  type SteelMarkedFault,
} from './steel-checked';
import type { SteelSaidNote } from './steel-notes-said';

/**
 * The checker's marks as one note of the Structure step's card: the worst one with
 * its row, and how many more. A mark another note of the card says already is left to that note.
 */
export interface SteelMarked {
  readonly worst: SteelMarkedFault;
  /** The places marked besides the worst. */
  readonly more: number;
}

/** Whether a mark is named by this note and the engineer's list, not by a note of its own. */
export const steelFaultNamed = (fault: SteelFault): fault is SteelMarkedFault =>
  'row' in fault && !(STEEL_FAULTS_NOTED as readonly SteelFaultKind[]).includes(fault.kind);

/** The leg a mark stands at, from 1 along its row; `null` where it names none. */
export const steelFaultLegOf = (fault: SteelMarkedFault): number | null =>
  fault.kind === 'foot' || fault.kind === 'end_hang' || fault.kind === 'anchor_edge'
    ? fault.line + 1
    : null;

/** How bad a mark is, the worst first: what hurts a person, then the roof, then the frame, then the work. */
const WORST: Readonly<Record<SteelMarkedFault['kind'], number>> = {
  head_room: 0,
  over_opening: 1,
  lid: 2,
  foot: 3,
  no_line: 4,
  span: 5,
  rafter_span: 6,
  end_hang: 7,
  rail_supports: 8,
  leg_short: 9,
  anchor_deep: 10,
  anchor_edge: 11,
  low_edge: 12,
  piece_long: 13,
};

/** The maker's notes that say what the checker marks, by the mark. */
const SAID_BY: Partial<Record<SteelFaultKind, string>> = {
  anchor_deep: 'anchor_deep',
  anchor_edge: 'anchor_edge',
  rail_supports: 'few_supports',
};

/** Whether a line of the maker's names this mark on its row already. */
const saidAlready = (fault: SteelMarkedFault, said: readonly SteelSaidNote[]): boolean =>
  said.some(
    (note) =>
      note.kind !== 'asked' &&
      note.say.kind === SAID_BY[fault.kind] &&
      note.rows.includes(fault.row + 1),
  );

/** How far past its rule a mark stands: of two of one kind, the farther is the worse. */
function pastOf(fault: SteelMarkedFault): number {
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
    (fault): fault is SteelMarkedFault => steelFaultNamed(fault) && !saidAlready(fault, said),
  );
  const [worst] = [...own].sort(
    (a, b) => WORST[a.kind] - WORST[b.kind] || pastOf(b) - pastOf(a) || a.row - b.row,
  );
  return worst === undefined ? null : { worst, more: own.length - 1 };
}
