import { MM_PER_M } from '../format/measurement';
import type { GroundPoint } from './ground';
import { distanceToSegment, pointInside } from './roof-shape';
import type { SteelFault, SteelFootPart } from './steel-faults-kinds';
import {
  barCodeOf,
  barKindOf,
  barSizeKey,
  footAt,
  legEndCode,
  minus3,
  OPENING_BARS,
  pointOf,
  ROOF_RAIL_BARS,
  SPOT_HALF_M,
  type SteelClash,
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  sizeAt,
  sizeB,
  spotFootKey,
  spotKindOf,
  type V3,
} from './steel-maker';
import { floorAt } from './steel-maker-floor';
import { footClearOf } from './steel-maker-hand';
import {
  groundRing,
  type SteelKeepOff,
  type SteelRoofSite,
  type SteelRowAsk,
  type SteelSite,
} from './steel-maker-input';
import { segmentOver } from './steel-maker-segments';

/**
 * Where the checker finds a part on what it must not stand on or over: its own reading
 * of the roofs, on the shared ring maths (`roof-shape.ts`), not the maker's — so a slip in the maker's
 * test shows here.
 */

const ground = ([east, north]: V3): GroundPoint => ({ east, north });

/** How far a point stands from a ring's sides (`closed`), or from a line through its points. */
function fromSides(ring: readonly GroundPoint[], p: GroundPoint, closed: boolean): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = closed ? 0 : 1; i < ring.length; i++) {
    const a = ring[i === 0 ? ring.length - 1 : i - 1] as GroundPoint;
    best = Math.min(best, distanceToSegment(p, a, ring[i] as GroundPoint));
  }
  return best;
}

/** Whether a point stands within `reach` of an area's box. */
const nearBox = ({ box }: SteelKeepOff, p: GroundPoint, reach: number) =>
  p.east >= box.west - reach &&
  p.east <= box.east + reach &&
  p.north >= box.south - reach &&
  p.north <= box.north + reach;

/** Whether a foot of half-width `half` at `p` meets what a person keeps it off. */
function meets(off: SteelKeepOff, p: GroundPoint, half: number): boolean {
  const reach = half + (off.apart ?? 0);
  if (!nearBox(off, p, reach)) return false;
  const ring = groundRing(off.ring);
  if (off.apart !== undefined) return fromSides(ring, p, false) < reach;
  return pointInside(p, ring) || fromSides(ring, p, true) < half;
}

/** What a foot of half-width `half` at `p` stands on that it must not: a thing, or past the roof's edge. */
function footClash(roof: SteelRoofSite, p: GroundPoint, half: number): SteelClash | null {
  for (const off of roof.keepOff) if (meets(off, p, half)) return off.why;
  const ring = groundRing(roof.ring);
  if (!pointInside(p, ring)) return 'edge';
  for (let i = 0; i < ring.length; i++) {
    const b = ring[(i + 1) % ring.length] as GroundPoint;
    const side = distanceToSegment(p, ring[i] as GroundPoint, b);
    if (side < half + (roof.sideIn[i] ?? 0)) return 'edge';
  }
  return null;
}

/** One table's feet as the checker reads them. */
interface Feet {
  readonly made: SteelMade;
  readonly row: SteelRowMade;
  readonly roof: SteelRoofSite;
  readonly clear: number;
  readonly out: SteelFault[];
}

function footFault(
  feet: Feet,
  p: V3,
  half: number,
  at: { readonly line: number; readonly end: number },
  part: SteelFootPart,
) {
  const why = footClash(feet.roof, ground(p), half);
  if (why !== null) feet.out.push({ kind: 'foot', row: feet.row.index, why, part, ...at });
}

/** A sloped roof's own small feet and a cable frame's anchors: each keeps its own small half. */
export type SmallFoot = Exclude<SteelFootPart, 'plate' | 'mat' | 'base'>;
export const SMALL_FEET: ReadonlySet<SteelSpotKind> = new Set<SmallFoot>([
  'hook',
  'hanger',
  'roof_foot',
  'flashing',
  'seam_clamp',
  'bracket',
  'line_anchor',
]);
export const isSmallFoot = (kind: SteelSpotKind | null): kind is SmallFoot =>
  kind !== null && SMALL_FEET.has(kind);

/**
 * A cap's plate stands where the cap is cast, on a column stub: it meets nothing the stub does not, and
 * one standing on no stub stands on the roof's floor, a thing it must not be.
 */
function capFault(feet: Feet, p: V3, at: { readonly line: number; readonly end: number }) {
  const on = feet.roof.stubs.some((stub) => pointInside(ground(p), groundRing(stub.ring)));
  if (!on) feet.out.push({ kind: 'foot', row: feet.row.index, why: 'thing', part: 'plate', ...at });
}

/** The plates and the mats of a table, each by its foot's size, and the small feet a roof holds. */
function plateFaults(feet: Feet) {
  const { spots } = feet.made;
  for (let i = feet.row.spots[0]; i < feet.row.spots[1]; i++) {
    const kind = spotKindOf(spots.kind[i] as number);
    const at = { line: spots.line[i] as number, end: spots.end[i] as number };
    if (isSmallFoot(kind)) {
      footFault(feet, pointOf(spots.at, i), SPOT_HALF_M + feet.clear, at, kind);
      continue;
    }
    const foot = footAt(feet.made, spotFootKey(spots, i));
    if ((kind !== 'plate' && kind !== 'mat') || foot === undefined) continue;
    if (foot.kind === 'cap') {
      capFault(feet, pointOf(spots.at, i), at);
      continue;
    }
    const plated = kind === 'plate' && (foot.kind === 'bolt' || foot.kind === 'roof');
    const side = plated ? foot.plateMm[0] : foot.sizeMm[0];
    footFault(feet, pointOf(spots.at, i), side / MM_PER_M / 2 + feet.clear, at, kind);
  }
}

/** Both ends of each base rail of a weights frame, by the rail's width. */
function baseFaults(feet: Feet) {
  const { bars } = feet.made;
  for (let i = feet.row.bars[0]; i < feet.row.bars[1]; i++) {
    if (barKindOf(bars.kind[i] as number) !== 'base') continue;
    const size = sizeAt(feet.made, barSizeKey(bars, i));
    const half = (size === undefined ? 0 : sizeB(size) / 2) + feet.clear;
    const line = bars.line[i] as number;
    footFault(feet, pointOf(bars.from, i), half, { line, end: legEndCode('front') }, 'base');
    footFault(feet, pointOf(bars.to, i), half, { line, end: legEndCode('back') }, 'base');
  }
}

/**
 * The feet of a table that stand where no foot may: plates, a weights frame's mats and base rail ends,
 * a sloped roof's own feet and a cable frame's anchors.
 */
export function feetFaults(
  made: SteelMade,
  site: SteelSite,
  row: SteelRowMade,
  ask: SteelRowAsk,
  out: SteelFault[],
) {
  const roof = site.roofs[ask.roof];
  if (roof === undefined) return;
  const feet = { made, row, roof, clear: footClearOf(ask.frame), out };
  plateFaults(feet);
  baseFaults(feet);
}

/** A bar over an opening; lower than its lid swung open, a second fault. */
function openingFault(
  opening: SteelKeepOff,
  at: { readonly row: number; readonly bar: number; readonly low: number },
  out: SteelFault[],
) {
  const { row, bar, low } = at;
  const thing = opening.id === undefined ? {} : { thing: opening.id };
  out.push({ kind: 'over_opening', row, bar, ...thing });
  const lid = (opening.heightM ?? 0) + (opening.lidM ?? 0);
  if (opening.lidM !== undefined && low < lid)
    out.push({ kind: 'lid', row, bar, m: low, ...thing });
}

/** The bars of a table over an opening, and those lower than a hatch's lid swung open. */
export function openingFaults(
  made: SteelMade,
  site: SteelSite,
  row: SteelRowMade,
  ask: SteelRowAsk,
  out: SteelFault[],
) {
  const roof = site.roofs[ask.roof];
  const openings = (roof?.keepOff ?? []).filter((off) => off.why === 'opening');
  const deck = ask.sides[0]?.table.deck;
  if (openings.length === 0 || deck === undefined) return;
  const { bars } = made;
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    if (!OPENING_BARS.has(bars.kind[i] as number)) continue;
    const [a, b] = [pointOf(bars.from, i), pointOf(bars.to, i)];
    const low = Math.min(a[2], b[2]) - floorAt(roof, deck, a[0], a[1]);
    for (const opening of openings)
      if (segmentOver(opening, [a[0], a[1]], [b[0], b[1]]))
        openingFault(opening, { row: row.index, bar: i, low }, out);
  }
}

/** What a rail stands on: a lower rail on the roof's own feet alone, as its cleats carry the rails over it. */
const UNDER_RAIL = barCodeOf('under_rail');
const holdsRail = (rail: number, kind: SteelSpotKind): boolean =>
  SMALL_FEET.has(kind) || (kind === 'cleat' && rail !== UNDER_RAIL);
/** A support stands under a rail when it is this near its line seen from above. */
const UNDER_M = 0.15;

/** The rails of a table as whole runs: pieces of one kind joined end to end, as their indices come. */
function railRuns(made: SteelMade, row: SteelRowMade): number[][] {
  const { bars } = made;
  const runs: number[][] = [];
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    if (!ROOF_RAIL_BARS.has(bars.kind[i] as number)) continue;
    const last = runs.at(-1);
    const prev = last?.at(-1);
    const joined =
      prev === i - 1 &&
      bars.kind[prev] === bars.kind[i] &&
      Math.hypot(...minus3(pointOf(bars.to, prev), pointOf(bars.from, i))) < 1e-3;
    if (last !== undefined && joined) last.push(i);
    else runs.push([i]);
  }
  return runs;
}

/** A place that may hold a rail. */
interface RailHold {
  readonly kind: SteelSpotKind;
  readonly at: GroundPoint;
}

/** How many supports stand under a rail's run: points a few centimetres apart, a hook and its screws, are one. */
function supportsUnder({ bars }: SteelMade, run: readonly number[], holds: readonly RailHold[]) {
  const pieces = run.map(
    (i) => [ground(pointOf(bars.from, i)), ground(pointOf(bars.to, i))] as const,
  );
  const rail = bars.kind[run[0] as number] as number;
  const under: GroundPoint[] = [];
  for (const { kind, at: p } of holds) {
    if (!holdsRail(rail, kind)) continue;
    const near = pieces.some(([a, b]) => distanceToSegment(p, a, b) <= UNDER_M);
    if (near && under.every((q) => Math.hypot(q.east - p.east, q.north - p.north) > SPOT_HALF_M))
      under.push(p);
  }
  return under.length;
}

/** The rails of a table that stand on fewer than two supports: a rail on one or none floats. */
export function railFaults(made: SteelMade, row: SteelRowMade, out: SteelFault[]) {
  const { spots } = made;
  const runs = railRuns(made, row);
  if (runs.length === 0) return;
  const holds: RailHold[] = [];
  for (let i = row.spots[0]; i < row.spots[1]; i++) {
    const kind = spotKindOf(spots.kind[i] as number);
    if (kind !== null) holds.push({ kind, at: ground(pointOf(spots.at, i)) });
  }
  for (const run of runs) {
    const n = supportsUnder(made, run, holds);
    if (n < 2) out.push({ kind: 'rail_supports', row: row.index, bar: run[0] as number, n });
  }
}
