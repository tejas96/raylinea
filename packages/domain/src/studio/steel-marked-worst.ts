import type { LegEnd } from './steel';
import {
  STEEL_FAULTS_NOTED,
  type SteelFault,
  type SteelFaultKind,
  type SteelListedFault,
  type SteelMarkedFault,
} from './steel-checked';
import { legEndOf, NO_LINE } from './steel-leg-code';
import type { SteelSaidNote } from './steel-notes-said';

/**
 * The checker's marks as one note of the Structure step's card: the worst one with
 * its row, and how many more. A mark another note of the card says already is left to that note.
 */
export interface SteelMarked {
  readonly worst: SteelMarkedGroup;
  /** The places besides the worst line's own: each mark, though the engineer's list says those that read alike once. */
  readonly more: number;
}

/** Marks that read alike, said as one line: the first of them, and how many there are. */
export interface SteelMarkedGroup<Fault extends SteelMarkedFault = SteelMarkedFault> {
  readonly fault: Fault;
  readonly n: number;
}

/** Whether a mark is named by this note and the engineer's list, not by a note of its own. */
export const steelFaultNamed = (fault: SteelFault): fault is SteelMarkedFault =>
  'row' in fault && !(STEEL_FAULTS_NOTED as readonly SteelFaultKind[]).includes(fault.kind);

/** Whether the engineer's list has a line for a mark: a low edge has a note of its own there. */
export const steelFaultListed = (fault: SteelFault): fault is SteelListedFault =>
  steelFaultNamed(fault) && fault.kind !== 'low_edge';

/** The leg a mark stands at: its line from 1 along its row, and its end where the mark names one. */
export interface SteelFaultLeg {
  readonly leg: number;
  readonly end: LegEnd | null;
}

/** The leg a mark stands at; `null` where it names none, as a sloped roof's own feet stand on no line. */
export function steelFaultLegOf(fault: SteelMarkedFault): SteelFaultLeg | null {
  if (fault.kind !== 'foot' && fault.kind !== 'end_hang' && fault.kind !== 'anchor_edge')
    return null;
  if (fault.line === NO_LINE) return null;
  const end = 'end' in fault ? (legEndOf(fault.end)?.end ?? null) : null;
  return { leg: fault.line + 1, end };
}

/** The figure a mark's line says, to the centimetre or the millimetre: two that round alike read alike. */
function figureOf(fault: SteelMarkedFault): string {
  if (fault.kind === 'no_line') return (fault.x1 - fault.x0).toFixed(2);
  if (fault.kind === 'rail_supports') return String(fault.n);
  if ('mm' in fault) return String(Math.round(fault.mm));
  return 'm' in fault ? fault.m.toFixed(2) : '';
}

/** What a mark's line says: its row, its leg, what is there and its figure. */
function readsAs(fault: SteelMarkedFault): string {
  const at = steelFaultLegOf(fault);
  const why = 'why' in fault ? fault.why : 'of' in fault ? fault.of : '';
  return [fault.row, at?.leg, at?.end, fault.kind, why, figureOf(fault)].join('|');
}

/** The marks as the lines that name them, in their order: those that read alike are one, with their count. */
export function steelMarksGrouped<Fault extends SteelMarkedFault>(
  faults: readonly Fault[],
): readonly SteelMarkedGroup<Fault>[] {
  const groups = new Map<string, SteelMarkedGroup<Fault>>();
  for (const fault of faults) {
    const key = readsAs(fault);
    const first = groups.get(key);
    groups.set(key, first === undefined ? { fault, n: 1 } : { ...first, n: first.n + 1 });
  }
  return [...groups.values()];
}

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
      ('of' in note.say && 'of' in fault ? note.say.of === fault.of : true) &&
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
  const lines = steelMarksGrouped(own);
  const [worst] = [...lines].sort(
    ({ fault: a }, { fault: b }) =>
      WORST[a.kind] - WORST[b.kind] || pastOf(b) - pastOf(a) || a.row - b.row,
  );
  return worst === undefined ? null : { worst, more: own.length - worst.n };
}
