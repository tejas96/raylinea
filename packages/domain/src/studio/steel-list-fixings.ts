import { MM_PER_M } from '../format/measurement';
import { STEEL_FIXINGS, type SteelFixing, type SteelFixingSize } from '../format/steel-facts';
import type { HangerInto } from '../format/steel-fixing-facts';
import type { RoofMaterial } from './roof-material';
import { boltOnSaleMm } from './steel-bolt-fit';
import { type Tally, tally } from './steel-list-feet';
import {
  barKindOf,
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  spotKindOf,
} from './steel-maker';
import { askFor, type SteelMakerSite, type SteelRowAsk } from './steel-maker-input';

/**
 * The fixings of rails on a sloped roof, each by its kind and size, and the seals the roof
 * table's rain column asks with them: a sealing washer (EPDM) under each screw or bolt through a sheet,
 * a shingle's flashing or a tile's crown; an EPDM pad under each roof foot and short rail on a
 * trapezoidal or corrugated sheet (a corrugated sheet's hanger feet take the washer, not a pad).
 * A tile laid back over its hook, a slab's hanger in resin and a seam clamp seal themselves. Each hanger
 * bolt by its size: as deep into what it is set in as the pack says (a slab's, the frame's anchor depth),
 * through the tile and screed over a slab, and up past the rail's underside, with its resin where it is
 * set in resin. And the clamps that stand on zinc steel: near the sea each takes a nylon washer.
 */

/** One fixing as it is bought: its kind, its size as the trade writes it, and how many. */
export interface SteelFixingLine {
  readonly kind: SteelFixing;
  readonly name: string;
  readonly n: number;
}

/** Hanger bolts of one size: the thread and length, mm, and whether each is set in resin. */
export interface SteelHangerLine {
  readonly dMm: number;
  readonly longMm: number;
  readonly resin: boolean;
  readonly n: number;
}

export interface SteelFixings {
  readonly lines: readonly SteelFixingLine[];
  readonly hangers: readonly SteelHangerLine[];
  /** Aluminium clamps standing on zinc steel: near the sea each takes a nylon washer. */
  readonly zincClamps: number;
  /** Sealing washers (EPDM), one under each screw or bolt through the roof's cover. */
  readonly washers: number;
  /** EPDM pads, one under each roof foot and each short rail on a metal sheet. */
  readonly pads: number;
}

/** The fixings that are bolts, written with their metric thread: the rest are screws. */
const BOLTS: ReadonlySet<SteelFixing> = new Set(['j_hook', 'coach_screw']);
/** Where a coach screw goes through the cover itself: a sheet over a wooden purlin, a shingle's flashing. */
const COACH_THROUGH: ReadonlySet<RoofMaterial> = new Set([
  'trapezoidal_sheet',
  'corrugated_gi',
  'asphalt_shingle',
]);
/** Where a hanger bolt goes through a sheet, a panel or a tile: each takes a sealing washer. */
const HANGER_THROUGH: ReadonlySet<RoofMaterial> = new Set([
  'corrugated_gi',
  'puf_panel',
  'fibre_cement',
  'tiles_on_rcc',
  // Through the crown of a country tile, into a solid board: drilled and sealed (plan §8).
  'country_tile',
]);
/** The metal sheets whose feet and short rails stand on an EPDM pad. */
const PADDED: ReadonlySet<RoofMaterial> = new Set(['trapezoidal_sheet', 'corrugated_gi']);

/** A fixing's size as the trade writes it: `M8 × 150` for a bolt, `5.5 × 75` for a screw. */
export const steelFixingName = (kind: SteelFixing, size: SteelFixingSize): string =>
  `${BOLTS.has(kind) ? 'M' : ''}${size.dMm} × ${size.longMm}`;

/** Every fixing is a small part the maker lays: a fixing the maker cannot code fails here. */
const FIXINGS_LAID: readonly SteelSpotKind[] = STEEL_FIXINGS satisfies readonly SteelSpotKind[];
const isFixing = (kind: SteelSpotKind): kind is SteelFixing => FIXINGS_LAID.includes(kind);

/** Whether a fixing or a hanger on a roof of this material goes through its cover and takes a washer. */
function washed(kind: SteelSpotKind, material: RoofMaterial): boolean {
  if (kind === 'screw' || kind === 'purlin_screw' || kind === 'j_hook') return true;
  if (kind === 'coach_screw') return COACH_THROUGH.has(material);
  return kind === 'hanger' && HANGER_THROUGH.has(material);
}

/** What each roof's hanger bolts are set in. */
const HANGER_INTO: Partial<Record<RoofMaterial, HangerInto>> = {
  rcc: 'slab',
  tiles_on_rcc: 'slab',
  corrugated_gi: 'purlin',
  puf_panel: 'purlin',
  fibre_cement: 'purlin',
  country_tile: 'board',
};
/** The holds whose clamps stand on the frame's own steel purlins. */
const ON_STEEL: readonly string[] = ['blocks', 'bolted', 'walk_under'];

/** A running count of the fixings by kind, of the seals under them, the hangers and the clamps on zinc. */
interface Counted {
  readonly fixings: Map<SteelFixing, number>;
  readonly hangers: Tally<Omit<SteelHangerLine, 'n'>>;
  washers: number;
  pads: number;
  zincClamps: number;
}

type Site = Pick<SteelMakerSite, 'roofs' | 'fixings' | 'fixingSizes'>;

/** A table's hanger bolt: by what it is set in, how deep, through the tile and screed, up to the rail. */
function hangerOf(ask: SteelRowAsk, material: RoofMaterial, site: Site) {
  const into = HANGER_INTO[material];
  if (into === undefined) return null;
  const start = site.fixingSizes.hanger[into];
  const floors = site.roofs[ask.roof]?.floors ?? [];
  const floor = floors.find((one) => one.side === undefined) ?? floors[0];
  const tile = material === 'tiles_on_rcc' ? (floor?.tileMm?.value ?? 0) : 0;
  const railMm = ask.frame.parts.rail?.h ?? 0;
  const up = Math.max(0, ask.lowM * MM_PER_M - railMm) + site.fixingSizes.hangerPastMm;
  const longMm = boltOnSaleMm((start.intoMm ?? ask.frame.foot.anchorMm) + tile + up);
  return { dMm: start.dMm, longMm, resin: start.resin };
}

/** One part of a table, on a roof of this material, added to the count: a fixing, its seal, a hanger, a clamp on zinc. */
function partCounted(kind: SteelSpotKind, on: RowOn, out: Counted) {
  if (isFixing(kind)) out.fixings.set(kind, (out.fixings.get(kind) ?? 0) + 1);
  if (washed(kind, on.material)) out.washers += 1;
  if (on.padded && kind === 'roof_foot') out.pads += 1;
  if (kind === 'hanger' && on.hanger !== null)
    out.hangers.add(`${on.hanger.dMm}|${on.hanger.longMm}|${on.hanger.resin}`, on.hanger);
  if (on.zinc && (kind === 'mid' || kind === 'end')) out.zincClamps += 1;
}

/** What a table's roof and frame say of its parts' fixings. */
interface RowOn {
  readonly material: RoofMaterial;
  readonly padded: boolean;
  readonly hanger: Omit<SteelHangerLine, 'n'> | null;
  /** Its clamps stand on the frame's zinc steel. */
  readonly zinc: boolean;
}

/** One table's fixings and seals, on its roof's material, added to the count. */
function rowCounted(
  made: SteelMade,
  row: SteelRowMade,
  ask: SteelRowAsk,
  site: Site,
  out: Counted,
) {
  const material = site.roofs[ask.roof]?.material;
  if (material === undefined) return;
  const on: RowOn = {
    material,
    padded: PADDED.has(material),
    hanger: hangerOf(ask, material, site),
    zinc: ON_STEEL.includes(ask.hold) && ask.frame.parts.purlin?.mat === 'steel',
  };
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    const kind = spotKindOf(made.spots.kind[i] as number);
    if (kind !== null) partCounted(kind, on, out);
  }
  if (!on.padded) return;
  for (let i = row.bars[0]; i < row.bars[1]; i++)
    if (barKindOf(made.bars.kind[i] as number) === 'short_rail') out.pads += 1;
}

/** The roof feet of the rows with no screw or bolt counted: a purlin of no known kind, or a membrane's posts. */
export const feetUnfixed = (made: SteelMade): number =>
  made.rows.reduce((sum, { spots: [from, to] }) => {
    let feet = 0;
    for (let i = from; i < to; i++) {
      const kind = spotKindOf(made.spots.kind[i] as number);
      if (kind !== null && isFixing(kind)) return sum;
      if (kind === 'roof_foot') feet += 1;
    }
    return sum + feet;
  }, 0);

/** Every fixing of the steel by its kind and size, the seals under them, the hangers and the clamps on zinc. */
export function fixingsOf(made: SteelMade, asks: readonly SteelRowAsk[], site: Site): SteelFixings {
  const out: Counted = { fixings: new Map(), hangers: tally(), washers: 0, pads: 0, zincClamps: 0 };
  for (const row of made.rows) {
    const ask = askFor(asks, row);
    if (ask !== undefined) rowCounted(made, row, ask, site, out);
  }
  const lines = STEEL_FIXINGS.flatMap((kind) => {
    const n = out.fixings.get(kind) ?? 0;
    return n > 0 ? [{ kind, name: steelFixingName(kind, site.fixings[kind]), n }] : [];
  });
  const { washers, pads, zincClamps } = out;
  return { lines, hangers: out.hangers.list(), washers, pads, zincClamps };
}
