import type { ModelPoint, SteelFault } from '@raylinea/domain';
import { barCodeOf, pointOf, type SteelAnswer, spotCodeOf } from '@raylinea/domain/studio-kernel';
import type { SteelMarkedDrawn } from './steel-drawn';
import { legsOf } from './steel-legs-of';

/**
 * The parts drawn orange on the 3D: what the checker marked, while the
 * engineer's list names it; the legs with no free place and their feet, while their note shows; and the
 * rail-less points with no rib, while their sheet stands.
 * A foot is its leg and every small part at that leg's place, with a ring where it stands; a row's fault
 * is its long bars, the steel that runs the row's length.
 */

type Made = SteelAnswer['made'];

/** The bars that run a row's length: what a row's own fault (a span, its low edge) is drawn on. */
const LONG: ReadonlySet<number> = new Set(
  (['purlin', 'long', 'rail', 'roof_rail', 'under_rail', 'base', 'cable'] as const).map(barCodeOf),
);

const NO_RIB = spotCodeOf('no_rib');

/** A leg's place in a table: its line, its end, and its side of a tent (absent: both sides). */
interface LegPlace {
  readonly line: number;
  readonly end: number;
  readonly side?: number;
}

/** The parts of a leg's place in a table: its leg bars and every small part there. */
function legPlace(made: Made, table: number, at: LegPlace, out: Marked) {
  const row = made.rows[table];
  if (row === undefined) return;
  const { bars, spots } = made;
  const here = (list: Made['bars'] | Made['spots'], i: number) =>
    list.line[i] === at.line &&
    list.end[i] === at.end &&
    (at.side === undefined || list.tentSide[i] === at.side);
  for (const { bar, floor } of legsOf(made, row)) {
    if (!here(bars, bar) || out.bars.has(bar)) continue;
    out.bars.add(bar);
    const [east, north, up] = floor;
    out.feet.push({ east, north, up });
  }
  for (let i = row.spots[0]; i < row.spots[1]; i++) if (here(spots, i)) out.spots.add(i);
}

/** A line's bars of a table, at both ends: its legs, its rafter. */
function linePlace(made: Made, table: number, line: number, out: Marked) {
  const row = made.rows[table];
  if (row === undefined) return;
  for (let i = row.bars[0]; i < row.bars[1]; i++)
    if (made.bars.line[i] === line && !LONG.has(made.bars.kind[i] as number)) out.bars.add(i);
}

/** A row's long bars; a row with none, all its bars. */
function rowPlace(made: Made, table: number, out: Marked) {
  const row = made.rows[table];
  if (row === undefined) return;
  const all: number[] = [];
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    all.push(i);
    if (LONG.has(made.bars.kind[i] as number)) out.bars.add(i);
  }
  if (!all.some((i) => out.bars.has(i))) for (const i of all) out.bars.add(i);
}

interface Marked {
  readonly bars: Set<number>;
  readonly spots: Set<number>;
  readonly feet: ModelPoint[];
}
/** The rail-less points with no rib: a ring over the panels where each clamp wants to stand. */
export function steelNoRibMarked({ made }: SteelAnswer): SteelMarkedDrawn {
  const out = noneMarked();
  for (let i = 0; i < made.spots.count; i++) {
    if (made.spots.kind[i] !== NO_RIB) continue;
    const [east, north, up] = pointOf(made.spots.at, i);
    out.feet.push({ east, north, up });
  }
  return listed(out);
}

const noneMarked = (): Marked => ({ bars: new Set(), spots: new Set(), feet: [] });

const FEET: ReadonlySet<number> = new Set((['plate', 'anchor', 'hanger'] as const).map(spotCodeOf));

/** A table's feet: every plate, anchor and hanger bolt of it. */
function feetPlace(made: Made, table: number, out: Marked) {
  const row = made.rows[table];
  if (row === undefined) return;
  for (let i = row.spots[0]; i < row.spots[1]; i++)
    if (FEET.has(made.spots.kind[i] as number)) out.spots.add(i);
}

/** Where one fault is drawn. */
function faultPlace(made: Made, fault: SteelFault, out: Marked) {
  if (!('row' in fault)) return;
  switch (fault.kind) {
    case 'foot':
    case 'anchor_edge':
      return legPlace(made, fault.row, fault, out);
    case 'anchor_deep':
    case 'slab_has':
      return feetPlace(made, fault.row, out);
    case 'end_hang':
    case 'rafter_span':
      return linePlace(made, fault.row, fault.line, out);
    case 'rail_supports':
    case 'over_opening':
    case 'lid':
    case 'leg_short':
    case 'piece_long':
      out.bars.add(fault.bar);
      return;
    default:
      return rowPlace(made, fault.row, out);
  }
}

const listed = (out: Marked): SteelMarkedDrawn => ({
  bars: [...out.bars].sort((a, b) => a - b),
  spots: [...out.spots].sort((a, b) => a - b),
  feet: out.feet,
});

/** Every part the checker marked. */
export function steelFaultsMarked(answer: SteelAnswer): SteelMarkedDrawn {
  const out = noneMarked();
  for (const fault of answer.faults) faultPlace(answer.made, fault, out);
  return listed(out);
}

/** The legs with no free place, and their feet. */
export function steelStuckMarked(answer: SteelAnswer): SteelMarkedDrawn {
  const out = noneMarked();
  answer.made.rows.forEach((row, table) => {
    for (const note of row.notes)
      if (note.kind === 'stuck')
        for (const { end } of note.feet)
          legPlace(answer.made, table, { line: note.line, end, side: note.side ?? 0 }, out);
  });
  return listed(out);
}
