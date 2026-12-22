import { MM_PER_M } from '../format/measurement';
import type { EdgeStripRule, SteelMarketFacts } from '../format/steel-facts';
import { type GroundBox, type GroundPoint, ringBox } from './ground';
import type { PanelSize } from './panel-rows';
import type { PanelRow } from './panels';
import type { RoofMaterial, RoofShape } from './roof-material';
import type { SceneFace } from './roof-scene';
import { distanceToSegment, pointInside } from './roof-shape';
import type {
  STEEL_READY,
  SteelBolt,
  SteelFloor,
  SteelFrame,
  SteelHand,
  SteelReady,
} from './steel';
import { handOnSide, tentSideOf } from './steel-hand-side';
import type { SteelClash, SteelNote, SteelTable, V3 } from './steel-maker';

/**
 * What the steel maker reads (`T-M05-005`): each roof as the feet meet it — its outline and walls,
 * what stands on it, its floor — and each table of panels in its own ways. `steel-maker-site.ts`
 * builds the roofs and `steel-maker-asks.ts` the tables from a design; the maker reads nothing else.
 */

/** A point seen from above: east and north. */
export type P2 = readonly [number, number];

/** A ready frame this release knows by name. */
export type KnownReady = (typeof STEEL_READY)[number];

/** What a foot keeps off, seen from above. */
export interface SteelKeepOff {
  readonly why: SteelClash;
  /** An area's corners; with `apart`, a line through its points that a foot keeps `apart` from. */
  readonly ring: readonly P2[];
  readonly apart?: number;
  /** A box round it, for the quick test. */
  readonly box: GroundBox;
  /** The thing it is, by id. */
  readonly id?: string;
  /** A thing's height, and how high its lid stands when it swings open (a hatch): for the checker. */
  readonly heightM?: number;
  readonly lidM?: number;
}

/** A floor that falls: metres down for each metre, and to where. */
export interface SteelFall {
  readonly per: number;
  /** The way it falls, when no drain is marked; `null` with drains. */
  readonly down: P2 | null;
  readonly drains: readonly P2[];
  /** Where the floor stands highest, in the measure of `fallOf`: it drops from there. */
  readonly top: number;
}

/** One roof, as the feet meet it. */
export interface SteelRoofSite {
  readonly ring: readonly P2[];
  /** For each side, how far its wall's inner face stands in from the outline (0: an open edge). */
  readonly sideIn: readonly number[];
  readonly keepOff: readonly SteelKeepOff[];
  /** Column stubs: offered as a foot with a cap when one stands near. */
  readonly stubs: readonly { readonly id: string; readonly ring: readonly P2[] }[];
  readonly fall: SteelFall | null;
  /** The beams below a slab, as a person marked them; `null`: not known. */
  readonly beams: { readonly every: number; readonly from: P2; readonly deg: number } | null;
  /** A stone slab: every leg line stands on a beam. */
  readonly onBeams: boolean;
  /** Tape corners a person chose: where the tape starts, and a point it runs toward. */
  readonly starts: readonly { readonly at: P2; readonly toward: P2 }[];
  /** What it is made of; a roof of `other`, what a person said it is like (`floors[].like`). */
  readonly material: RoofMaterial;
  readonly shape: RoofShape;
  /** What a person said of its floor and of each of its sides: a sloped roof's ribs, rafters, purlins. */
  readonly floors: readonly SteelFloor[];
  /** How high its walls stand over the ground: the edge strip is no wider. */
  readonly wallM: number;
}

/** The roofs of a design as the feet meet them, and the longest piece a person can carry up. */
export interface SteelSite {
  readonly roofs: readonly SteelRoofSite[];
  /** The longest piece a person can carry up: no bar is longer. */
  readonly carryM?: number;
}

/** The market's facts the maker reads beside the roofs, each said, none left to a default. */
export interface SteelMakerSite extends SteelSite {
  /** The free height asked under a walk-under frame or a pergola (India 2.44 m); `null`: the frame's own. */
  readonly freeM: number | null;
  /** The market's strip along a roof's edges where the wind pulls hardest; `null`: its code names none. */
  readonly edgeStrip: EdgeStripRule | null;
  /** A short rail across a sheet's ribs: its length, the thinnest sheet it takes, its screws. */
  readonly sheetRail: SteelMarketFacts['sheetRail'];
  /** A bolt reaches at most this share of the slab it is set in. */
  readonly slabDepthShare: number;
  /** How far a clamp may stand off the frame's clamp share where a panel names no clamp range, m. */
  readonly clampSlackM: number;
  /** A cap cast on a column stub: as high as the pack's block, its J-bolts the block's. */
  readonly cap: { readonly highMm: number; readonly jBolt: SteelBolt };
  /** The size of each fixing of a rail's foot on a sloped roof. */
  readonly fixings: SteelMarketFacts['fixings'];
  /** How the bolted joints are made, and the sections the steel comes in (an inner sleeve is one). */
  readonly joints: SteelMarketFacts['joints'];
  readonly sections: SteelMarketFacts['sections'];
  /** Anchors' edge distance, hanger bolts, clamps' bolts and the nylon washer near the sea. */
  readonly fixingSizes: SteelMarketFacts['fixingSizes'];
}

/** The facts of the market's pack a site takes. */
export function makerSiteOf(
  site: SteelSite,
  pack: SteelMarketFacts,
  freeM: number | null,
): SteelMakerSite {
  const { edgeStrip, sheetRail, fixings, joints, sections, fixingSizes } = pack;
  return {
    ...site,
    ...{ freeM, edgeStrip, sheetRail, fixings, joints, sections, fixingSizes },
    slabDepthShare: pack.foot.slabDepthShare,
    clampSlackM: pack.clamp.slackMm / MM_PER_M,
    cap: { highMm: pack.foot.block.sizeMm[2], jBolt: { ...pack.bolts.anchor, torqueNm: null } },
  };
}

/** The ready frames whose own maker decides, whatever the row's hold: a maker's system or kit. */
export const MAKER_FRAMES: ReadonlySet<KnownReady> = new Set(['cable', 'railless', 'in_roof']);
/** The ready frames with no lines of legs of their own: those, and a pergola's posts. */
export const NO_LEG_LINES: ReadonlySet<KnownReady> = new Set([...MAKER_FRAMES, 'pergola']);
/** Whether a frame's ready name is one of a set: a name this release does not know is in none. */
export const readyIn = (set: ReadonlySet<KnownReady>, ready: SteelReady): boolean =>
  (set as ReadonlySet<string>).has(ready);

/** One band of a table: a row's panels, where they stand in the table's own ways. */
export interface SteelBand {
  /** Its first panel edge along the table, and its low edge up it. */
  readonly x: number;
  readonly s: number;
  readonly size: PanelSize;
  readonly gapM: number;
  readonly across: number;
  readonly tiers: number;
  /** The places that hold a panel: tier × across + place. */
  readonly filled: ReadonlySet<number>;
  readonly panelKg: number | null;
  /** The panel's mounting holes apart, along its long side; `null`: not known. */
  readonly holeSpacingM: number | null;
  /** How tall the panel's frame stands, mm: its end clamps and their bolts; `null`: not known. */
  readonly frameMm: number | null;
  /**
   * Where a clamp may hold the panel on its clamped edge, metres from its corner, and whether its
   * maker allows clamps on its short side; `null`: not known (rail-less and cable frames ask it first).
   */
  readonly clamp: {
    readonly fromM: number;
    readonly toM: number;
    readonly shortSide: boolean;
  } | null;
}

/** One side of a table: its ways and its bands, the lead row's first. */
export interface SteelSideAsk {
  readonly table: SteelTable;
  readonly bands: readonly SteelBand[];
}

/** One table as the maker reads it: a row, or two rows saved as one table of two ways. */
export interface SteelRowAsk {
  /** The panel rows, by id, the one that leads first. */
  readonly rows: readonly string[];
  /** Its place in the answer's rows. */
  readonly index: number;
  readonly roof: number;
  readonly hold: PanelRow['hold'];
  readonly form: PanelRow['form'];
  /** The low edge's height over the surface. */
  readonly lowM: number;
  /** A tent has two, back to back; side 1 stands on side 0's top legs. */
  readonly sides: readonly SteelSideAsk[];
  readonly frame: SteelFrame;
  readonly hand: SteelHand | null;
  /** The side of its roof the table lies on, as the 3D model draws it; `null` on a flat roof. */
  readonly face: SceneFace | null;
  /** What the table says before any maker: the back row's own frame or hand, which it does not use. */
  readonly notes?: readonly SteelNote[];
}

/** A table's own name across asks of other rows: its lead row, by id. */
export const leadOf = (ask: Pick<SteelRowAsk, 'rows'>): string => ask.rows[0] ?? '';

/** A ring seen from above as the ground's own points, read once a ring. */
const grounds = new WeakMap<readonly P2[], readonly GroundPoint[]>();
export function groundRing(ring: readonly P2[]): readonly GroundPoint[] {
  const known = grounds.get(ring);
  if (known !== undefined) return known;
  const made = ring.map(([east, north]) => ({ east, north }));
  grounds.set(ring, made);
  return made;
}

/** Whether a point lies inside a ring; on its side is outside (`pointInside`). */
export const inRing = (ring: readonly P2[], e: number, n: number): boolean =>
  pointInside({ east: e, north: n }, groundRing(ring));

/** How far a point stands from the segment `a`–`b` (`distanceToSegment`). */
export const toSegment = (a: P2, b: P2, e: number, n: number): number =>
  distanceToSegment(
    { east: e, north: n },
    { east: a[0], north: a[1] },
    { east: b[0], north: b[1] },
  );

/** How far a point stands from a ring's sides (`closed`) or from a line through its points. */
export function toRing(ring: readonly P2[], e: number, n: number, closed = true): number {
  const points = groundRing(ring);
  const at = { east: e, north: n };
  let best = Number.POSITIVE_INFINITY;
  for (let i = closed ? 0 : 1; i < points.length; i++) {
    const a = points[i === 0 ? points.length - 1 : i - 1] as GroundPoint;
    best = Math.min(best, distanceToSegment(at, a, points[i] as GroundPoint));
  }
  return best;
}

/** The box round a ring seen from above (`ringBox`). */
export const ringBoxOf = (ring: readonly P2[]): GroundBox => ringBox(groundRing(ring));

/** Whether a point stands within `reach` of a box. */
export const nearBox = (box: GroundBox, e: number, n: number, reach: number): boolean =>
  e >= box.west - reach &&
  e <= box.east + reach &&
  n >= box.south - reach &&
  n <= box.north + reach;

function keptOff(off: SteelKeepOff, e: number, n: number, half: number): boolean {
  const reach = half + (off.apart ?? 0);
  if (!nearBox(off.box, e, n, reach)) return false;
  if (off.apart !== undefined) return toRing(off.ring, e, n, false) < reach;
  return inRing(off.ring, e, n) || toRing(off.ring, e, n) < half;
}

/** Past the roof's edge, or nearer its wall than a foot's half. */
function pastEdge(roof: SteelRoofSite, e: number, n: number, half: number): boolean {
  const ring = groundRing(roof.ring);
  const at = { east: e, north: n };
  if (!pointInside(at, ring)) return true;
  for (let i = 0; i < ring.length; i++) {
    const b = ring[(i + 1) % ring.length] as GroundPoint;
    if (distanceToSegment(at, ring[i] as GroundPoint, b) < half + (roof.sideIn[i] ?? 0))
      return true;
  }
  return false;
}

type Clash = Pick<SteelKeepOff, 'why' | 'id'>;
const EDGE: Clash = { why: 'edge' };

/** What a foot (half-width `half`, its gap in) meets first at a point: a thing by its id, or the edge. */
export function clashOf(roof: SteelRoofSite, at: V3, half: number): Clash | null {
  const [e, n] = at;
  for (const off of roof.keepOff) if (keptOff(off, e, n, half)) return off;
  return pastEdge(roof, e, n, half) ? EDGE : null;
}

/** Why a foot cannot stand at a point of a roof; `null` where it may. */
export const clashAt = (roof: SteelRoofSite, at: V3, half: number): SteelClash | null =>
  clashOf(roof, at, half)?.why ?? null;

/** Upright panels: their long side up the tilt. Sideways panels lie with it along the row. */
export const isSideways = (band: SteelBand): boolean => band.size.alongM > band.size.upM;

/** A band's step along the table from one panel edge to the next: a panel and its gap. */
export const pitchOf = (band: Pick<SteelBand, 'size' | 'gapM'>): number =>
  band.size.alongM + band.gapM;
/** Where a tier of a band starts up the table: its panels' low edge. */
export const tierLowOf = (band: Pick<SteelBand, 's' | 'size' | 'gapM'>, tier: number): number =>
  band.s + tier * (band.size.upM + band.gapM);
/** How deep a band's panels stand up the table, from its low edge to its top. */
export const bandDeepOf = (band: Pick<SteelBand, 'size' | 'gapM' | 'tiers'>): number =>
  band.tiers * (band.size.upM + band.gapM) - band.gapM;
/** How wide a band's panels stand along the table, from its first panel edge to its last. */
export const bandWideOf = (band: Pick<SteelBand, 'size' | 'gapM' | 'across'>): number =>
  band.across * pitchOf(band) - band.gapM;
/** How far a side of a table reaches along it: to the last panel edge of its farthest band. */
export const sideWideOf = (bands: readonly SteelBand[]): number =>
  Math.max(0, ...bands.map((band) => band.x + bandWideOf(band)));

/**
 * The ask a made table came from. Asks are numbered by their place in the list the maker was given;
 * a list passed on its own may be another, so the number is checked.
 */
export function askFor<Ask extends { readonly index: number }>(
  asks: readonly Ask[],
  row: { readonly index: number },
): Ask | undefined {
  const at = asks[row.index];
  return at?.index === row.index ? at : asks.find((ask) => ask.index === row.index);
}

/** A table's ask as one of its sides reads it: a tent's second side may have changes of its own. */
export const askOnSide = (ask: SteelRowAsk, side: number): SteelRowAsk =>
  ask.hand?.far === undefined ? ask : { ...ask, hand: handOnSide(ask.hand, tentSideOf(side)) };
