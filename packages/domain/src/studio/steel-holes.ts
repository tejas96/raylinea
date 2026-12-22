import { MM_PER_M } from '../format/measurement';
import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { SteelFrame } from './steel';
import { holeMmOf } from './steel-bolt-fit';
import { handOnSide, tentSideOf } from './steel-hand-side';
import { along, holeList, type Piece, type Put, type SteelHole, throughOf } from './steel-holes-on';
import { plateHolesOf } from './steel-holes-plates';
import { REACH_M, spotHoles } from './steel-holes-spots';
import {
  barKindOf,
  barSizeKey,
  dot3,
  flat3,
  minus3,
  placeKeyOf,
  plus3,
  pointOf,
  type SteelMade,
  type SteelRowMade,
  sizeAt,
  spotKindOf,
  times3,
  unit3,
} from './steel-maker';
import { BRACE_PAST_M } from './steel-maker-braces';
import { boltFor } from './steel-maker-hand';
import { askFor, type SteelRowAsk } from './steel-maker-input';
import { ventMmOf } from './steel-maker-joint-parts';
import { placeOf } from './steel-maker-run';
import type { SteelBarKind } from './steel-parts';

export type { HoleSide, SteelHole } from './steel-holes-on';

/** A brace's hole stands as far in from each of its ends as its steel passes it. */
const BRACE_IN_M = BRACE_PAST_M;
const BRACES: readonly SteelBarKind[] = ['brace', 'cross', 'knee'];

/**
 * The holes of each piece for the workshop (`T-M05-005`): each hole's distance from the piece's first
 * end and its place across the side it goes through, in whole millimetres, its size, that side, and a
 * slot where the site never lines up to the millimetre (the leg at its rafter, the purlin at its
 * cleats). Each hole is as wide as the bolt that goes through it, a person's where they set one, and
 * its clearance; two bolts of one joint are two holes; through a closed tube a hole crosses both
 * walls. A brace's holes stand 25 mm in from its ends; a drain hole stands beside each cleat in a
 * purlin's lip; a joint plate's last bolts keep the pack's cut-edge distance from its ends; a welded
 * tube leg has its vent and drain hole near its plate. The flat plates' own holes — a leg's cleat
 * plate, a base plate — are listed by their part (`plateHolesOf`).
 */

/** A table as its pieces' holes read it: its parts, its frame, the brace bolt of each of its lines, the pack's joints. */
interface Table {
  readonly row: SteelRowMade;
  readonly frame: SteelFrame;
  /** A brace's bolt hole, by the brace's place in the list. */
  readonly braceMm: (bar: number) => number;
  readonly joints: SteelJointFacts;
}

/**
 * The holes a brace makes in a leg it is bolted to: on the leg's web where the brace runs along the
 * section's height, else on its flange; through both walls of a tube.
 */
function braceHoles(made: SteelMade, piece: Piece, table: Table, j: number, put: Put) {
  const kind = barKindOf(made.bars.kind[j] as number);
  if (kind === null || !BRACES.includes(kind)) return;
  const a = pointOf(made.bars.from, j);
  const b = pointOf(made.bars.to, j);
  const w = unit3(minus3(b, a));
  const mm = table.braceMm(j);
  const height = Math.abs(dot3(flat3(w), flat3(piece.up)));
  const side = height >= Math.SQRT1_2 ? 'web' : 'flange';
  for (const hole of [plus3(a, times3(w, BRACE_IN_M)), minus3(b, times3(w, BRACE_IN_M))]) {
    const on = along(piece, hole, REACH_M.brace ?? 0);
    if (on !== null) put(on, { mm, side, ...throughOf(piece) });
  }
}

/** A welded tube leg's vent and drain hole near its plate, before the zinc: its middle the sawn end's distance up. */
function ventHoles(made: SteelMade, table: Table, i: number, put: Put) {
  const mm = ventOf(made, table.row, i, table.joints);
  if (mm !== null) {
    const up = (table.joints.edgeHoles.rolled * mm) / MM_PER_M;
    put(up, { mm, side: 'web', through: true, vent: true });
  }
}

/** A leg's vent and drain hole, mm: a closed tube with a base plate welded under it; `null` for any other. */
function ventOf(made: SteelMade, row: SteelRowMade, i: number, joints: SteelJointFacts) {
  const size = sizeAt(made, barSizeKey(made.bars, i));
  const mm = size === undefined ? null : ventMmOf(size, joints);
  if (mm === null || barKindOf(made.bars.kind[i] as number) !== 'leg') return null;
  const place = placeKeyOf(made.bars, i);
  for (let j = row.spots[0]; j < row.spots[1]; j++) {
    const plate = spotKindOf(made.spots.kind[j] as number) === 'plate';
    if (plate && placeKeyOf(made.spots, j) === place) return mm;
  }
  return null;
}

/** The welded tube legs and the vent and drain hole each takes before the zinc, by its size. */
export function steelVentsOf(made: SteelMade, joints: SteelJointFacts) {
  const by = new Map<number, number>();
  for (const row of made.rows)
    for (let i = row.bars[0]; i < row.bars[1]; i++) {
      const mm = ventOf(made, row, i, joints);
      if (mm !== null) by.set(mm, (by.get(mm) ?? 0) + 1);
    }
  return [...by].map(([mm, legs]) => ({ mm, legs }));
}

function pieceHoles(made: SteelMade, table: Table, i: number): SteelHole[] {
  const kind = barKindOf(made.bars.kind[i] as number);
  if (kind === null) return [];
  const { row } = table;
  const a = pointOf(made.bars.from, i);
  const long = made.bars.long[i] as number;
  const w = unit3(minus3(pointOf(made.bars.to, i), a));
  const size = sizeAt(made, barSizeKey(made.bars, i));
  const piece: Piece = { kind, a, w, up: pointOf(made.bars.up, i), long, size };
  const { put, holes } = holeList(piece);
  if (BRACES.includes(kind)) {
    const mm = table.braceMm(i);
    put(BRACE_IN_M, { mm, side: 'face' });
    put(long - BRACE_IN_M, { mm, side: 'face' });
    return holes();
  }
  if (kind === 'leg') {
    for (let j = row.bars[0]; j < row.bars[1]; j++) braceHoles(made, piece, table, j, put);
    ventHoles(made, table, i, put);
  }
  for (let j = row.spots[0]; j < row.spots[1]; j++) spotHoles(made, piece, table, j, put);
  return holes();
}

/** The holes for the workshop: each bar's by its place in `made.bars`, each flat plate's by its place in `made.spots`. */
export interface SteelHoles {
  readonly bars: readonly (readonly SteelHole[])[];
  readonly plates: ReadonlyMap<number, readonly SteelHole[]>;
}

/**
 * The holes of every bar and every flat plate; a bar of a row whose frame is gone has none. `asks` are
 * the tables as the maker read them: a person's brace bolt on a line sizes its holes. `joints`: the
 * pack's edge distances, cast holes and vents.
 */
export function steelHolesOf(
  made: SteelMade,
  frames: readonly SteelFrame[],
  asks: readonly SteelRowAsk[],
  joints: SteelJointFacts,
): SteelHoles {
  const bars: SteelHole[][] = Array.from({ length: made.bars.count }, () => []);
  for (const row of made.rows) {
    const frame = frames.find((one) => one.id === row.frame);
    if (frame === undefined) continue;
    const hand = askFor(asks, row)?.hand ?? null;
    const braceMm = (bar: number) => {
      const side = hand && handOnSide(hand, tentSideOf(made.bars.tentSide[bar]));
      const id = row.ids[made.bars.line[bar] as number] ?? null;
      return holeMmOf(boltFor(frame, side, 'brace', placeOf(id)));
    };
    const table = { row, frame, braceMm, joints };
    for (let i = row.bars[0]; i < row.bars[1]; i++) bars[i] = pieceHoles(made, table, i);
  }
  return { bars, plates: plateHolesOf(made, joints) };
}
