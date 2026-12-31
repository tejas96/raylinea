import { MM_PER_M } from '../format/measurement';
import { toCentimetre } from './ground';
import type { RoofMaterial } from './roof-material';
import { placeOn, type SteelNote, type SteelPieces, type SteelTable } from './steel-maker';
import { jointClamp } from './steel-maker-clamps';
import { clampOn } from './steel-maker-fasten';
import { NOTHING, type TableMade } from './steel-maker-frame';
import {
  bandWideOf,
  isSideways,
  pitchOf,
  type SteelBand,
  type SteelMakerSite,
  type SteelRoofSite,
  type SteelRowAsk,
  tierLowOf,
} from './steel-maker-input';
import { clampIn } from './steel-maker-roof-run';
import {
  gridOnPath,
  lapsOf,
  onRoof,
  pathAlong,
  type RoofSide,
  ribsAsked,
  ribsOf,
  roofSideOf,
  type SideGrid,
} from './steel-maker-roof-site';

/**
 * Rail-less: the ribs are the rails. One bracket under each clamp point, on the nearest
 * rib inside the panel's clamp range, never on a lap rib; the bracket follows the roof's material — a
 * rib bracket on a trapezoidal sheet, a crown bracket on corrugated sheet, a seam clamp on a standing
 * seam. The clamped edge must cross the ribs, which run up the slope: the panels lie sideways, unless
 * their maker allows clamps on the short side. A point with no rib in its range is marked and counted,
 * the slide under one rib pitch that lands the most is offered (*Fit to the ribs*), and until every
 * point lands, or the person takes rails, the row has no steel: another frame is never bought unasked.
 */

/** The bracket of each material, and which of the bracket maker's screw counts it takes. */
const BRACKETS: Partial<
  Record<
    RoofMaterial,
    { readonly spot: 'bracket' | 'seam_clamp'; readonly screws: 'rib' | 'crown' | 'seam' }
  >
> = {
  trapezoidal_sheet: { spot: 'bracket', screws: 'rib' },
  corrugated_gi: { spot: 'bracket', screws: 'crown' },
  standing_seam: { spot: 'seam_clamp', screws: 'seam' },
};

/** *Fit to the ribs* tries slides this far apart: a row's place is saved to the centimetre. */
const SLIDE_STEP_M = 0.01;
/** A rib this near a lap is the lap. */
const LAP_NEAR_M = 0.01;
/** A low edge this near the bracket's height needs no change. */
const LOW_NEAR_M = 0.005;

/** One clamp point: where it stands up the table, the range it may take a rib in, the place it wants. */
export interface ClampPoint {
  readonly s: number;
  /** The far side of the joint it holds, up the table: its clamp is placed from there. */
  readonly joint: number;
  readonly lo: number;
  readonly hi: number;
  readonly want: number;
  /** Whether a panel lies on either side of the joint up the table. */
  readonly l: boolean;
  readonly r: boolean;
}

/** The clamp points of a band on its edges along the row: two a panel at each joint up the table. */
function pointsOf(band: SteelBand, share: number): ClampPoint[] {
  const clamp = band.clamp;
  if (clamp === null) return [];
  const L = band.size.alongM;
  const filled = (p: number, k: number) =>
    k >= 0 && k < band.tiers && band.filled.has(k * band.across + p);
  const out: ClampPoint[] = [];
  for (let p = 0; p < band.across; p++) {
    const left = band.x + p * pitchOf(band);
    for (let k = 0; k <= band.tiers; k++) {
      const [l, r] = [filled(p, k - 1), filled(p, k)];
      if (!l && !r) continue;
      const joint = tierLowOf(band, k);
      const on = { s: joint - clampIn(l, r, band.gapM), joint, l, r };
      out.push({ ...on, lo: left + clamp.fromM, hi: left + clamp.toM, want: left + L * share });
      out.push({
        ...on,
        lo: left + L - clamp.toM,
        hi: left + L - clamp.fromM,
        want: left + L * (1 - share),
      });
    }
  }
  return out;
}

/** The ribs a band's clamp points may take, along the row, in order, the lap ribs left out. */
function ribsAlong(side: RoofSide, table: SteelTable, band: SteelBand, ribs: SideGrid) {
  const range = [band.x - 1, band.x + bandWideOf(band) + 1] as const;
  const path = pathAlong(table, band.s, 0);
  const all = gridOnPath(side, ribs, path, side.along, range);
  const laps = lapsOf(side);
  const lapAt = laps === null ? [] : gridOnPath(side, laps, path, side.along, range);
  return all.filter((x) => lapAt.every((lap) => Math.abs(lap - x) > LAP_NEAR_M));
}

/** The first of sorted places at or past `x`, by halving. */
function firstFrom(sorted: readonly number[], x: number): number {
  let [lo, hi] = [0, sorted.length];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((sorted[mid] as number) < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * The rib nearest the place a point wants, inside its range, with the row slid `by`; `null` with
 * none. `ribs` are in order along the row: the two either side of the wanted place, held inside the
 * range, are the only ones that can be nearest.
 */
function ribFor(ribs: readonly number[], point: ClampPoint, by: number): number | null {
  const target = Math.min(point.hi, Math.max(point.lo, point.want));
  const at = firstFrom(ribs, target + by);
  let best: number | null = null;
  for (const i of [at - 1, at]) {
    const rib = ribs[i];
    if (rib === undefined) continue;
    const x = rib - by;
    if (x < point.lo - 1e-9 || x > point.hi + 1e-9) continue;
    if (best === null || Math.abs(x - point.want) < Math.abs(best - point.want)) best = x;
  }
  return best;
}

/** A band's clamp points and the ribs they may take, both in order along the row. */
interface OnRibs {
  readonly ribs: readonly number[];
  readonly points: readonly ClampPoint[];
}

const landed = (bands: readonly OnRibs[], by: number) =>
  bands.reduce(
    (sum, { ribs, points }) =>
      sum + points.filter((point) => ribFor(ribs, point, by) !== null).length,
    0,
  );

/**
 * The slide of the row under one rib pitch that lands the most clamp points on a rib, the smallest
 * such slide first; and how many it lands. The Panels step moves the row by it, with one yes: `kept`
 * says how far along itself the row truly goes once its place is saved, so what is offered is what lands.
 */
export function raillessSlideOf(
  bands: readonly OnRibs[],
  pitch: number,
  kept: (slideM: number) => number,
): { readonly slideM: number; readonly lands: number } {
  let best = { slideM: 0, lands: landed(bands, 0) };
  for (let k = 1; k * SLIDE_STEP_M < pitch / 2 + 1e-9; k++) {
    for (const by of [k * SLIDE_STEP_M, -k * SLIDE_STEP_M]) {
      const lands = landed(bands, kept(by));
      if (lands > best.lands) best = { slideM: by, lands };
    }
  }
  return best;
}

/** How far along itself a table goes for a slide of its place on the ground, saved to the centimetre. */
function keptOn({ a: [east, north] }: SteelTable) {
  const flat = Math.hypot(east, north) || 1;
  return (slideM: number) => {
    const went = toCentimetre({ east: (east / flat) * slideM, north: (north / flat) * slideM });
    return (went.east * east + went.north * north) / (flat * flat);
  };
}

/** What waits before rail-less can be laid on this roof: a fact not given, or a sheet it cannot take. */
function waitsOf(roof: SteelRoofSite, side: RoofSide, ask: SteelRowAsk): SteelNote | null {
  const kit = ask.frame.railless;
  if (kit === undefined) return { kind: 'asks', fact: 'maker' };
  const ribs = ribsAsked(side);
  if (ribs !== null) return { kind: 'asks', fact: ribs };
  if (roof.material === 'standing_seam') return null;
  const floor = side.floor;
  const wide = floor?.ribWideMm?.value;
  const sheet = floor?.sheetMm?.value;
  if (wide === undefined) return { kind: 'asks', fact: 'rib_wide' };
  if (wide > kit.ribMostMm.value)
    return { kind: 'no_frame', why: 'rib_wide', material: roof.material };
  if (sheet === undefined) return { kind: 'asks', fact: 'sheet_mm' };
  if (sheet < kit.sheetLeastMm.value)
    return { kind: 'no_frame', why: 'sheet_thin', material: roof.material };
  return null;
}

/** One band's clamp points, each on its rib or off any, and what it says. */
interface BandPlan {
  readonly band: SteelBand;
  readonly points: readonly { readonly point: ClampPoint; readonly x: number | null }[];
  readonly ribs: readonly number[];
}

/** Where each of a band's clamp points lands; what it waits on goes into `notes`. */
function bandPlan(
  ask: SteelRowAsk,
  table: SteelTable,
  band: SteelBand,
  how: { readonly side: RoofSide; readonly ribs: SideGrid },
  notes: SteelNote[],
): BandPlan | null {
  if (band.clamp === null) {
    notes.push({ kind: 'asks', fact: 'clamp_range' });
    return null;
  }
  // Upright panels clamp on their long sides, which run with the ribs: no point would land on one.
  if (!isSideways(band) && !band.clamp.shortSide) {
    notes.push({ kind: 'turn' });
    return null;
  }
  const ribs = ribsAlong(how.side, table, band, how.ribs);
  const points = pointsOf(band, ask.frame.clampShare.share).map((point) => ({
    point,
    x: ribFor(ribs, point, 0),
  }));
  return { band, points, ribs };
}

/** A band's brackets, their screws and the clamps on them. */
function bandBrackets(
  pieces: SteelPieces,
  ask: SteelRowAsk,
  table: SteelTable,
  plan: BandPlan,
  how: {
    readonly spot: 'bracket' | 'seam_clamp';
    readonly screws: number;
    readonly pastMm: number;
  },
) {
  const clamp = clampOn(pieces, ask, { frame: plan.band, pastMm: how.pastMm });
  for (const { point, x } of plan.points) {
    if (x === null) continue;
    const under = onRoof(table, ask.lowM, x, point.s);
    pieces.spot(how.spot, under, table.n, table.u);
    for (let k = 0; k < how.screws; k++) pieces.spot('screw', under, table.n, table.u);
    const at = (offset: number) => placeOn(table, x, point.joint + offset, 0);
    const places = { l: point.l, r: point.r, gap: plan.band.gapM };
    jointClamp(pieces, places, at, table.n, table.u, clamp);
  }
}

/** The points of a band with no rib in reach, marked where they want to stand, and the slide offered. */
function noRib(pieces: SteelPieces, table: SteelTable, plans: readonly BandPlan[], every: number) {
  const all = plans.flatMap((plan) => plan.points);
  const missing = all.filter((one) => one.x === null);
  if (missing.length === 0) return null;
  for (const { point } of missing)
    pieces.spot('no_rib', placeOn(table, point.want, point.s, 0), table.n, table.u);
  const bands = plans.map(({ ribs, points }) => ({ ribs, points: points.map((one) => one.point) }));
  const { slideM, lands } = raillessSlideOf(bands, every, keptOn(table));
  return { kind: 'no_rib', points: missing.length, slideM, after: all.length - lands } as const;
}

/**
 * Rail-less brackets for a row on a sheet or a standing seam. A row with a clamp point still off any
 * rib gets none: its points are marked, and it says so.
 */
export function raillessSteel(
  pieces: SteelPieces,
  site: SteelMakerSite,
  ask: SteelRowAsk,
  roof: SteelRoofSite,
): TableMade {
  const bracket = BRACKETS[roof.material];
  const table = ask.sides[0]?.table;
  if (bracket === undefined || table === undefined)
    return { ...NOTHING, notes: [{ kind: 'no_frame', why: 'not_here', material: roof.material }] };
  const side = roofSideOf(roof, ask, site.edgeStrip);
  const waits = waitsOf(roof, side, ask);
  const ribs = ribsOf(side);
  const kit = ask.frame.railless;
  if (waits !== null || ribs === null || kit === undefined)
    return { ...NOTHING, notes: waits === null ? [] : [waits] };
  const notes: SteelNote[] = [];
  if (roof.material !== 'standing_seam' && side.floor?.lapAt === undefined)
    notes.push({ kind: 'asks', fact: 'laps' });
  const plans = (ask.sides[0]?.bands ?? []).flatMap((band) => {
    const plan = bandPlan(ask, table, band, { side, ribs }, notes);
    return plan === null ? [] : [plan];
  });
  for (let side = 1; side < ask.sides.length; side++) notes.push({ kind: 'side_off', side });
  const off = noRib(pieces, table, plans, ribs.every);
  if (off !== null) return { ...NOTHING, notes: [...notes, off] };
  const how = {
    spot: bracket.spot,
    screws: kit.screws[bracket.screws],
    pastMm: site.fixingSizes.clampPastMm,
  };
  for (const plan of plans) bandBrackets(pieces, ask, table, plan, how);
  // The panels sit on the brackets: the row's low edge becomes the bracket's height.
  const low = kit.heightMm.value / MM_PER_M;
  if (Math.abs(low - ask.lowM) > LOW_NEAR_M) notes.push({ kind: 'low_set', m: low });
  return { ...NOTHING, notes };
}
