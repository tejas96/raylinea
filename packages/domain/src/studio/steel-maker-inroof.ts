import { MM_PER_M } from '../format/measurement';
import type { RoofMaterial } from './roof-material';
import type { FaceEdgeKind, SceneFace } from './roof-scene';
import type { SteelInRoof } from './steel';
import {
  dot3,
  length3,
  minus3,
  placeOn,
  plus3,
  type SteelNote,
  type SteelPieces,
  type SteelTable,
  times3,
  type V3,
} from './steel-maker';
import { NOTHING, type TableMade } from './steel-maker-frame';
import {
  bandDeepOf,
  bandWideOf,
  leadOf,
  pitchOf,
  type SteelBand,
  type SteelRoofSite,
  type SteelRowAsk,
  tierLowOf,
} from './steel-maker-input';
import { onRoof } from './steel-maker-roof-site';
import { slopeOf } from './steel-maker-roof-waits';

/**
 * An in-roof kit: standard panels set into the roof, its trays and flashing in place of the cover.
 * No steel frame: the panels are the roof. Only on tiles, slate and shingle, at or above
 * the kit's least slope; one closed block a side, the panels touching at the kit's joint, kept the
 * kit's margin from hips, verges, the ridge and any change of slope; a panel of the kit's sizes. The
 * block's edge strips run once round its outer edges; the kit's own parts are counted from its typed
 * table (`steel-maker-kits.ts`).
 */

/** The roofs an in-roof kit takes the place of the cover on. */
const IN_ROOF_ON: ReadonlySet<RoofMaterial> = new Set([
  'clay_tile',
  'concrete_tile',
  'stone_coated_metal_tile',
  'slate',
  'asphalt_shingle',
]);

/** The edges a block keeps the kit's margin from; an eave it may reach. */
const KEEP_FROM: ReadonlySet<FaceEdgeKind> = new Set([
  'hip',
  'gable_end',
  'wall',
  'ridge',
  'break',
  'valley',
]);

/** A gap this near the kit's joint is the joint. */
const JOIN_NEAR_M = 0.001;
/** A low edge this near the kit's own needs no change. */
const LOW_NEAR_M = 0.005;
/** Blocks of one side meet this near. */
const MEET_NEAR_M = 0.01;

/** How far a point stands from a segment, in space. */
function toSegment3(a: V3, b: V3, p: V3): number {
  const ab = minus3(b, a);
  const t = Math.max(0, Math.min(1, dot3(minus3(p, a), ab) / (dot3(ab, ab) || 1)));
  return length3(minus3(p, plus3(a, times3(ab, t))));
}

/** The nearest a block's corners come to the edges of its side it keeps its margin from. */
function marginOf(face: SceneFace, corners: readonly V3[]): number {
  let least = Number.POSITIVE_INFINITY;
  face.edges.forEach((kind, i) => {
    if (!KEEP_FROM.has(kind)) return;
    const [a, b] = [face.corners[i], face.corners[(i + 1) % face.corners.length]];
    if (a === undefined || b === undefined) return;
    const [p, q]: [V3, V3] = [
      [a.east, a.north, a.up],
      [b.east, b.north, b.up],
    ];
    for (const c of corners) least = Math.min(least, toSegment3(p, q, c));
  });
  return least;
}

/** A band with every place filled and its panels at the kit's joint. */
const closed = (band: SteelBand, joinM: number) =>
  band.filled.size === band.across * band.tiers && Math.abs(band.gapM - joinM) <= JOIN_NEAR_M;

/**
 * A block of panels on one side of a roof, in the ways of the table that draws its edges: from its
 * first panel edge to its last along the row, from its low edge to its top up it.
 */
export interface KitBlock {
  /** The table that draws it, by its lead row. */
  readonly by: string;
  readonly table: SteelTable;
  readonly lowM: number;
  readonly face: SceneFace | null;
  readonly x0: number;
  readonly x1: number;
  readonly s0: number;
  readonly s1: number;
}

/** A band's stretch in a table's ways. */
function inWays(table: SteelTable, own: SteelTable, band: SteelBand) {
  const off = minus3(placeOn(own, band.x, band.s, 0), table.corner);
  const [x, s] = [dot3(off, table.a), dot3(off, table.u)];
  return { x0: x, x1: x + bandWideOf(band), s0: s, s1: s + bandDeepOf(band) };
}

/**
 * The blocks the tables of each side make. Tables whose bands share their ends along the row, meet up
 * the slope at the kit's joint and fill every place close one block, drawn by the first of them;
 * otherwise each band is a block of its own, and its tables are named in `open`.
 */
export function kitBlocksOf(asks: readonly SteelRowAsk[]): {
  readonly blocks: readonly KitBlock[];
  readonly open: ReadonlySet<string>;
} {
  const blocks: KitBlock[] = [];
  const open = new Set<string>();
  const bySide = new Map<SceneFace | number, SteelRowAsk[]>();
  for (const ask of asks) {
    const side = ask.face ?? ask.roof;
    bySide.set(side, [...(bySide.get(side) ?? []), ask]);
  }
  for (const group of bySide.values()) {
    const lead = group[0];
    const table = lead?.sides[0]?.table;
    if (lead === undefined || table === undefined) continue;
    const joinM = (lead.frame.inRoof?.joinMm.value ?? 0) / MM_PER_M;
    const bands = group.flatMap((ask) => {
      const own = ask.sides[0];
      return own === undefined ? [] : own.bands.map((band) => ({ ask, own: own.table, band }));
    });
    const rects = bands
      .map((one) => ({ ...one, ...inWays(table, one.own, one.band) }))
      .sort((p, q) => p.s0 - q.s0);
    const first = rects[0];
    const meets =
      first !== undefined &&
      rects.every(
        (one, i) =>
          closed(one.band, joinM) &&
          Math.abs(one.x0 - first.x0) <= MEET_NEAR_M &&
          Math.abs(one.x1 - first.x1) <= MEET_NEAR_M &&
          (i === 0 || Math.abs(one.s0 - (rects[i - 1]?.s1 ?? 0) - joinM) <= MEET_NEAR_M),
      );
    if (meets && first !== undefined) {
      const { x0, x1, s0 } = first;
      const s1 = Math.max(...rects.map((one) => one.s1));
      blocks.push({ by: leadOf(lead), table, lowM: lead.lowM, face: lead.face, x0, x1, s0, s1 });
      continue;
    }
    for (const { ask, own, band } of bands) {
      open.add(leadOf(ask));
      blocks.push({
        by: leadOf(ask),
        table: own,
        lowM: ask.lowM,
        face: ask.face,
        ...inWays(own, own, band),
      });
    }
  }
  return { blocks, open };
}

/** Whether a panel's sides fit the kit's window of sizes. */
function inWindow(band: SteelBand, kit: SteelInRoof): boolean {
  const within = (m: number, [lo, hi]: readonly [number, number]) =>
    m * MM_PER_M >= lo - 1e-6 && m * MM_PER_M <= hi + 1e-6;
  const long = Math.max(band.size.alongM, band.size.upM);
  const short = Math.min(band.size.alongM, band.size.upM);
  return within(long, kit.panelMm.long) && within(short, kit.panelMm.short);
}

/** A tray under each of a band's panels. */
function trays(pieces: SteelPieces, ask: SteelRowAsk, table: SteelTable, band: SteelBand) {
  for (const cell of band.filled) {
    const [k, p] = [Math.floor(cell / band.across), cell % band.across];
    const x = band.x + p * pitchOf(band) + band.size.alongM / 2;
    const s = tierLowOf(band, k) + band.size.upM / 2;
    pieces.spot('tray', onRoof(table, ask.lowM, x, s), table.n, table.a, {
      long: band.size.alongM,
    });
  }
}

/** A block's edge strips, once round its outer edges; how near it comes to an edge it keeps from. */
function blockEdges(pieces: SteelPieces, block: KitBlock): number {
  const { table, x0, x1, s0, s1 } = block;
  const at = (x: number, s: number) => onRoof(table, block.lowM, x, s);
  const corners = [at(x0, s0), at(x1, s0), at(x1, s1), at(x0, s1)];
  corners.forEach((from, i) => {
    const way = minus3(corners[(i + 1) % corners.length] as V3, from);
    const along = times3(way, 1 / (length3(way) || 1));
    pieces.spot('edge_flashing', plus3(from, times3(way, 0.5)), table.n, along, {
      long: length3(way),
    });
  });
  return block.face === null ? Number.POSITIVE_INFINITY : marginOf(block.face, corners);
}

/** Why an in-roof kit stops short on this row's roof; `null` where it may be laid. */
function kitWaits(ask: SteelRowAsk, roof: SteelRoofSite): SteelNote | null {
  const kit = ask.frame.inRoof;
  const table = ask.sides[0]?.table;
  if (!IN_ROOF_ON.has(roof.material) || table === undefined)
    return { kind: 'no_frame', why: 'not_here', material: roof.material };
  if (kit === undefined) return { kind: 'asks', fact: 'maker' };
  if (roof.shape === 'flat' || slopeOf(ask) < kit.leastDeg.value - 1e-9)
    return { kind: 'no_frame', why: 'too_flat', material: roof.material };
  if (!(ask.sides[0]?.bands ?? []).every((band) => inWindow(band, kit)))
    return { kind: 'no_frame', why: 'kit_size', material: roof.material };
  return null;
}

/** The kit's trays under each panel of one row, and the edge strips of the blocks it draws. */
export function inRoofSteel(
  pieces: SteelPieces,
  ask: SteelRowAsk,
  roof: SteelRoofSite,
  plan: ReturnType<typeof kitBlocksOf>,
): TableMade {
  const waits = kitWaits(ask, roof);
  const kit = ask.frame.inRoof;
  const side = ask.sides[0];
  if (waits !== null || kit === undefined || side === undefined)
    return { ...NOTHING, notes: waits === null ? [] : [waits] };
  const notes: SteelNote[] = [];
  const id = leadOf(ask);
  if (plan.open.has(id)) notes.push({ kind: 'block_open' });
  for (const band of side.bands) trays(pieces, ask, side.table, band);
  for (let side = 1; side < ask.sides.length; side++) notes.push({ kind: 'side_off', side });
  const margins = plan.blocks
    .filter((block) => block.by === id)
    .map((block) => blockEdges(pieces, block));
  const margin = Math.min(...margins);
  if (margin < kit.edgeMm.value / MM_PER_M - 1e-6) notes.push({ kind: 'block_margin', m: margin });
  // The panels lie in the roof's plane: the row's low edge becomes the kit's own.
  const low = kit.lowMm.value / MM_PER_M;
  if (Math.abs(low - ask.lowM) > LOW_NEAR_M) notes.push({ kind: 'low_set', m: low });
  return { ...NOTHING, notes };
}
