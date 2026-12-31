import { MM_PER_M } from '../format/measurement';
import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { SteelFrame, SteelSize } from './steel';
import { holeMmOf } from './steel-bolt-fit';
import { handOnSide, tentSideOf } from './steel-hand-side';
import { type Beside, besideOf } from './steel-holes-beside';
import {
  along,
  holeList,
  type Piece,
  type Put,
  type SteelHole,
  sideOut,
  throughOf,
} from './steel-holes-on';
import { plateHolesOf } from './steel-holes-plates';
import { spotHoles } from './steel-holes-spots';
import {
  barCodeOf,
  barKindOf,
  barSizeKey,
  minus3,
  placeKeyOf,
  placesIn,
  plus3,
  pointOf,
  type SteelMade,
  type SteelRowMade,
  sizeAt,
  sizeB,
  sizeH,
  spotCodeOf,
  spotKindOf,
  times3,
  unit3,
} from './steel-maker';
import { BRACE_PAST_M } from './steel-maker-brace-places';
import { boltFor } from './steel-maker-hand';
import { askFor, type SteelRowAsk } from './steel-maker-input';
import { ventMmOf } from './steel-maker-joint-parts';
import { LYING_RAILS } from './steel-maker-kinds';
import { placeOf } from './steel-maker-run';
import type { SteelBarKind } from './steel-parts';

export type { SteelHole } from './steel-holes-on';

/** A brace's hole stands as far in from each of its ends as its steel passes it. */
const BRACE_IN_M = BRACE_PAST_M;
const CLEAT = spotCodeOf('cleat');
const BRACES: readonly SteelBarKind[] = ['brace', 'cross', 'knee'];
const BRACE_BARS: ReadonlySet<number> = new Set(BRACES.map(barCodeOf));

/**
 * The holes of each piece for the workshop: each hole's distance from the piece's first
 * end and its place across the side it goes through, in whole millimetres, its size, that side, and a
 * slot where the site never lines up to the millimetre (the leg at its rafter, the purlin at its
 * cleats). Each hole is as wide as the bolt that goes through it, a person's where they set one, and
 * its clearance; two bolts of one joint are two holes; through a closed tube a hole crosses both
 * walls. A brace's holes stand 25 mm in from its ends; a drain hole stands beside each cleat in a
 * purlin's lower side; a joint plate's last bolts keep the pack's cut-edge distance from its ends; a welded
 * tube leg has its vent and drain hole near its plate. The flat plates' own holes — a leg's cleat
 * plate, a base plate — are listed by their part (`plateHolesOf`).
 *
 * Some pieces have none here: a rail on a sloped roof holds each part in the slot along it, a frame held by
 * weights is drilled as its maker's sheet says, and rods, cables, the wind sheet and an engineer's beams are not
 * drilled in the workshop.
 */

/** A table as its pieces' holes read it: its parts, its frame, the brace bolt of each of its lines, the pack's joints. */
interface Table {
  readonly row: SteelRowMade;
  /** Its small parts beside a piece, by their place in the list; on a pergola also the cleats of the knees under it. */
  readonly parts: Beside;
  /** Its braces beside a piece. */
  readonly braces: Beside;
  readonly frame: SteelFrame;
  /** A brace's bolt hole, by the brace's place in the list. */
  readonly braceMm: (bar: number) => number;
  readonly joints: SteelJointFacts;
}

/** A brace lies on a side of its leg, so their middle lines are half of each apart; one of no size is taken as none. */
const touchOf = (size: SteelSize | undefined): number =>
  size === undefined ? 0 : Math.max(sizeH(size), sizeB(size)) / 2;
/** What the way is out by where its numbers were cut to 32 bits. */
const TOUCH_M = 0.005;

/**
 * The holes a brace makes in a leg it is bolted to: in the side that it lies on, which its `up` points out
 * of; through both walls of a tube.
 */
function braceHoles(made: SteelMade, piece: Piece, table: Table, j: number, put: Put) {
  if (made.bars.tentSide[j] !== piece.tentSide) return;
  const a = pointOf(made.bars.from, j);
  const b = pointOf(made.bars.to, j);
  const w = unit3(minus3(b, a));
  const mm = table.braceMm(j);
  const side = sideOut(piece, pointOf(made.bars.up, j));
  const reach = touchOf(piece.size) + touchOf(sizeAt(made, barSizeKey(made.bars, j))) + TOUCH_M;
  for (const hole of [plus3(a, times3(w, BRACE_IN_M)), minus3(b, times3(w, BRACE_IN_M))]) {
    const on = along(piece, hole, reach);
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
  const code = made.bars.kind[i] as number;
  const kind = barKindOf(code);
  if (kind === null || LYING_RAILS.has(code)) return [];
  const a = pointOf(made.bars.from, i);
  const long = made.bars.long[i] as number;
  const w = unit3(minus3(pointOf(made.bars.to, i), a));
  const size = sizeAt(made, barSizeKey(made.bars, i));
  const tentSide = made.bars.tentSide[i] as number;
  const piece: Piece = { kind, a, w, up: pointOf(made.bars.up, i), long, size, tentSide };
  const { put, holes } = holeList(piece);
  if (BRACES.includes(kind)) {
    const mm = table.braceMm(i);
    put(BRACE_IN_M, { mm, side: 'face' });
    put(long - BRACE_IN_M, { mm, side: 'face' });
    return holes();
  }
  const ends = [a, pointOf(made.bars.to, i)] as const;
  if (kind === 'leg') {
    for (const j of table.braces(ends)) braceHoles(made, piece, table, j, put);
    ventHoles(made, table, i, put);
  }
  for (const j of table.parts(ends)) spotHoles(made, piece, table, j, put);
  return holes();
}

/** The small parts that make holes in a table's pieces: its own, and the knees' cleats of the row whose posts it stands on. */
function partsOf(made: SteelMade, { spots, postsOf }: SteelRowMade): readonly number[] {
  const own = placesIn(spots);
  const lead = made.rows.find(({ rows }) => postsOf !== undefined && rows.includes(postsOf));
  if (lead === undefined) return own;
  return [...own, ...placesIn(lead.spots).filter((j) => made.spots.kind[j] === CLEAT)];
}

/** Whether the holes of a frame are its maker's own to give: a low frame that weights hold down. */
export const drilledByMaker = (frame: Pick<SteelFrame, 'ready'>): boolean =>
  frame.ready === 'weights';

/** The holes for the workshop: each bar's by its place in `made.bars`, each flat plate's by its place in `made.spots`. */
export interface SteelHoles {
  readonly bars: readonly (readonly SteelHole[])[];
  readonly plates: ReadonlyMap<number, readonly SteelHole[]>;
}

/**
 * The holes of every bar and every flat plate; a bar of a row whose frame is gone, or whose maker drills it, has none. `asks` are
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
    if (frame === undefined || drilledByMaker(frame)) continue;
    const hand = askFor(asks, row)?.hand ?? null;
    const braceMm = (bar: number) => {
      const side = hand && handOnSide(hand, tentSideOf(made.bars.tentSide[bar]));
      const id = row.ids[made.bars.line[bar] as number] ?? null;
      return holeMmOf(boltFor(frame, side, 'brace', placeOf(id)));
    };
    const at = (spot: number) => pointOf(made.spots.at, spot);
    const parts = besideOf(partsOf(made, row).map((i) => ({ i, ends: [at(i), at(i)] })));
    const braces = besideOf(
      placesIn(row.bars)
        .filter((bar) => BRACE_BARS.has(made.bars.kind[bar] ?? -1))
        .map((i) => ({ i, ends: [pointOf(made.bars.from, i), pointOf(made.bars.to, i)] })),
    );
    const table = { row, parts, braces, frame, braceMm, joints };
    for (let i = row.bars[0]; i < row.bars[1]; i++) bars[i] = pieceHoles(made, table, i);
  }
  return { bars, plates: plateHolesOf(made, joints) };
}
