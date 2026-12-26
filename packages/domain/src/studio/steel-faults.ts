import { MM_PER_M } from '../format/measurement';
import { STEEL_SPAN_M } from '../format/steel-ranges';
import { walkedUnder } from './panel-holds';
import type { KnownHold } from './panel-layout';
import type { SteelFrame } from './steel';
import { cutMmOf } from './steel-cuts';
import { TO_MM_M } from './steel-edit';
import { anchorFaults } from './steel-faults-anchors';
import { feetFaults, openingFaults, railFaults } from './steel-faults-feet';
import type { SteelCheckInput, SteelFault } from './steel-faults-kinds';
import { lowEdgeShort, NO_LEG_LINES, readyIn } from './steel-made-by';
import {
  barKindOf,
  barSizeKey,
  dot3,
  length3,
  minus3,
  pointOf,
  type SteelRowMade,
  times3,
  type V3,
} from './steel-maker';
import { carryOf, rowSpanOf, walkUnderFreeOf } from './steel-maker-hand';
import { askFor, type SteelRowAsk } from './steel-maker-input';
import { endHangMost } from './steel-maker-lines';
import { tableRunsOf } from './steel-maker-run';

export type {
  SteelCheckInput,
  SteelFault,
  SteelFaultKind,
  SteelFootPart,
  SteelWalkFault,
} from './steel-faults-kinds';

/**
 * The steel's checker: it reads the parts as made and the roofs as they stand, and
 * marks what a person must look at. Where a foot stands, and a bolted foot's anchors in its slab, it
 * tests with its own reading of the roofs, not the maker's (`steel-faults-feet.ts`,
 * `steel-faults-anchors.ts`). It never marks strength: no word of it says a frame holds.
 */

/** The shortest leg a block or a plate takes: ours, confirm. */
const LEG_LEAST_M = 0.15;
/** The holds a tilted frame on legs is made for: their lines, ends and rafters are checked. */
const ON_LEGS: ReadonlySet<KnownHold> = new Set(['blocks', 'bolted', 'walk_under']);

/** One piece longer than a bar gives or than people carry up; a leg too short. */
function pieceFault(
  frame: SteelFrame,
  at: { readonly row: number; readonly bar: number; readonly m: number; readonly leg: boolean },
  most: { readonly bar: number; readonly carry: number | null },
  out: SteelFault[],
) {
  const { row, bar, m } = at;
  if (m > most.bar + 1e-6)
    out.push({ kind: 'piece_long', row, bar, m, most: most.bar, why: 'bar' });
  else if (most.carry !== null && m > most.carry + 1e-6)
    out.push({ kind: 'piece_long', row, bar, m, most: most.carry, why: 'carry' });
  // A weights frame's posts are short by design.
  if (at.leg && m < LEG_LEAST_M && frame.ready !== 'weights')
    out.push({ kind: 'leg_short', row, bar, m });
}

/** The pieces of a table longer than a bar gives or than people carry up, and the legs too short. */
function pieceFaults(
  input: SteelCheckInput,
  row: SteelRowMade,
  frame: SteelFrame,
  out: SteelFault[],
) {
  const { bars, sizes } = input.made;
  const most = {
    bar: frame.barM.metres - frame.rules.sawRestMm / MM_PER_M,
    carry: carryOf(frame, input.site.carryM),
  };
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    if (sizes[barSizeKey(bars, i)] === undefined) continue;
    const leg = barKindOf(bars.kind[i] as number) === 'leg';
    pieceFault(
      frame,
      { row: row.index, bar: i, m: cutMmOf(input.made, i) / MM_PER_M, leg },
      most,
      out,
    );
  }
}

/** The ends of each run past its last line, and a run of panels with no line under it. */
function endFaults(row: SteelRowMade, ask: SteelRowAsk, out: SteelFault[]) {
  const span = rowSpanOf(ask);
  for (const run of tableRunsOf(ask)[0] ?? []) {
    const inRun = row.lines
      .map((x, line) => ({ x, line }))
      .filter(({ x }) => x >= run.x0 - 1e-6 && x <= run.x1 + 1e-6);
    const [first, last] = [inRun[0], inRun.at(-1)];
    if (first === undefined || last === undefined) {
      out.push({ kind: 'no_line', row: row.index, x0: run.x0, x1: run.x1 });
      continue;
    }
    const most = endHangMost(ask, span, run.x1 - run.x0);
    const ends = [
      [first, first.x - run.x0],
      [last, run.x1 - last.x],
    ] as const;
    for (const [end, m] of ends)
      if (m > most + TO_MM_M)
        out.push({ kind: 'end_hang', row: row.index, line: end.line, m, most });
  }
}

/** The legs of each line farther apart along their rafter than the frame's rule. */
function rafterFaults(
  input: SteelCheckInput,
  row: SteelRowMade,
  ask: SteelRowAsk,
  out: SteelFault[],
) {
  const { bars } = input.made;
  const first = ask.sides[0]?.table;
  if (first === undefined) return;
  const most = Math.max(ask.frame.rules.rafterSpanM, STEEL_SPAN_M.min);
  const tops = new Map<number, V3[]>();
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    if (barKindOf(bars.kind[i] as number) !== 'leg') continue;
    const line = bars.line[i] as number;
    tops.set(line, [...(tops.get(line) ?? []), pointOf(bars.to, i)]);
  }
  // Up the table, square to the row: a tent's second side reads on past its top.
  const up = (p: V3) => dot3(minus3(p, first.corner), first.u);
  for (const [line, list] of tops) {
    const sorted = [...list].sort((p, q) => up(p) - up(q));
    for (let k = 1; k < sorted.length; k++) {
      const d = minus3(sorted[k] as V3, sorted[k - 1] as V3);
      const m = length3(minus3(d, times3(first.a, dot3(d, first.a))));
      if (m > most + TO_MM_M) out.push({ kind: 'rafter_span', row: row.index, line, m, most });
    }
  }
}

/** A table's own facts: its spans, ends and rafters, its low edge, its free height, its hold, its pieces. */
function tableFaults(
  input: SteelCheckInput,
  row: SteelRowMade,
  ask: SteelRowAsk,
  out: SteelFault[],
) {
  const { frame } = ask;
  // A pergola's purlins span its own bays between beams: past the rule's sag rod span they are marked.
  const pergola = frame.ready === 'pergola' ? frame.pergola : undefined;
  const most =
    frame.limits.spanM ??
    (pergola === undefined ? rowSpanOf(ask) + input.spanSlackM : frame.rules.sagRodM);
  for (const m of row.spans)
    if (m > most + TO_MM_M) out.push({ kind: 'span', row: row.index, m, most });
  if ((ON_LEGS as ReadonlySet<string>).has(ask.hold) && !readyIn(NO_LEG_LINES, frame.ready)) {
    endFaults(row, ask, out);
    rafterFaults(input, row, ask, out);
  }
  if (lowEdgeShort(ask.hold, ask.lowM, frame.rules.lowEdgeM))
    out.push({ kind: 'low_edge', row: row.index, m: ask.lowM });
  const free = walkUnderFreeOf(frame, input.site);
  const lowest = row.lowestM;
  // A pergola's beams with no size reach an unknown depth: its head room is not judged until sized.
  const unsized = pergola !== undefined && pergola.beams === null;
  const under = walkedUnder(ask.hold, ask.lowM, frame.ready);
  if (under && !unsized && lowest !== null && lowest < free - 1e-6)
    out.push({ kind: 'head_room', row: row.index, m: lowest });
  if (!(input.holdsOf(ask.roof) as readonly string[]).includes(ask.hold))
    out.push({ kind: 'hold', row: row.index });
  pieceFaults(input, row, frame, out);
}

/** Every fault of the steel, table by table, then the walkways'. */
export function steelFaultsOf(input: SteelCheckInput): SteelFault[] {
  const out: SteelFault[] = [];
  for (const row of input.made.rows) {
    const ask = askFor(input.asks, row);
    if (ask === undefined) continue;
    feetFaults(input.made, input.site, row, ask, out);
    anchorFaults(input.made, input.site, row, ask, out);
    openingFaults(input.made, input.site, row, ask, out);
    railFaults(input.made, row, out);
    tableFaults(input, row, ask, out);
  }
  return [...out, ...(input.walks ?? [])];
}
