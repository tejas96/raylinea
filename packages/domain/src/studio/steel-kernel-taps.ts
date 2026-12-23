import { MM_PER_M } from '../format/measurement';
import type { SteelMarketFacts } from '../format/steel-facts';
import { STEEL_SPAN_M } from '../format/steel-ranges';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { roofMaterialLike } from './panel-holds';
import { rowSurfaceOf } from './panel-stand';
import { upOn } from './roof-cuts';
import type { SetMetres } from './roof-parts';
import type { RoofScene } from './roof-scene';
import type { SteelFloor } from './steel';
import { type FloorSaid, steelFloorsSaid } from './steel-answers';
import { steelAskStartsOf } from './steel-ask-starts';
import { floorOn } from './steel-card';
import type { V3 } from './steel-maker';
import type { P2 } from './steel-maker-input';
import { alongOf, type SideMeasure, sideMeasureOf, upOf } from './steel-maker-roof-site';
import { type SteelTap, type SteelTapRefusal, steelTapPair, steelTapWaits } from './steel-taps';
import { STEEL_FLOOR_MARKS_MAX, STEEL_RIB_M } from './steel-values';

/**
 * What a tap on the roof writes of its floor: read in
 * the side's own measure, the one the steel maker lays rails by, so a purlin tapped is the purlin it
 * lays. Each tap that writes is one change, one Undo; the first of a line of two writes nothing.
 */

const CM = 100;
const HALF_TURN = 180;
const FULL_TURN = 360;
/** A drain tapped this near one already set is that drain, m: the floor keeps one drain there. */
const SAME_DRAIN_M = 0.01;
const round = (metres: number, per: number) => Math.round(metres * per) / per;
const person = (metres: number): SetMetres => ({ metres, setBy: 'person' });
const system = (metres: number): SetMetres => ({ metres, setBy: 'system' });

/** The side of a roof a point lies on, in the maker's measure, and the point on its surface. */
function sideAt(
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  document: StudioDocument,
  roof: number,
  at: GroundPoint,
): { readonly side: SideMeasure; readonly p: V3 } {
  const surface = rowSurfaceOf(scene, roof, at);
  const face =
    surface.side === null
      ? null
      : (scene.faces.filter((one) => one.roof === roof)[surface.side] ?? null);
  const ring = (document.roofs[roof]?.corners ?? []).map((c): P2 => [c.east, c.north]);
  return { side: sideMeasureOf(face, ring), p: [at.east, at.north, upOn(surface.deck, at)] };
}

/** A compass way, clockwise from north, in degrees from 0 to 360. */
const wayOf = (east: number, north: number) =>
  ((Math.atan2(east, north) * HALF_TURN) / Math.PI + FULL_TURN) % FULL_TURN;

/**
 * The beams' run where two beams were tapped: along the roof's edge most nearly square to the line
 * between the taps, since a house's beams run with its walls; their spacing is that line measured
 * square to the run. `null` where the taps are less than the shortest span apart: one beam twice.
 */
function beamsRun(corners: readonly GroundPoint[], a: GroundPoint, b: GroundPoint) {
  const [de, dn] = [b.east - a.east, b.north - a.north];
  const long = Math.hypot(de, dn);
  if (long < STEEL_SPAN_M.min) return null;
  let run: P2 = [-dn / long, de / long];
  let crossing = Number.POSITIVE_INFINITY;
  corners.forEach((from, i) => {
    const to = corners[(i + 1) % corners.length] as GroundPoint;
    const edge = Math.hypot(to.east - from.east, to.north - from.north);
    if (edge === 0) return;
    const u: P2 = [(to.east - from.east) / edge, (to.north - from.north) / edge];
    const dot = Math.abs((u[0] * de + u[1] * dn) / long);
    if (dot < crossing) [run, crossing] = [u, dot];
  });
  const every = Math.abs(-run[1] * de + run[0] * dn);
  if (every < STEEL_SPAN_M.min || every > STEEL_SPAN_M.max) return null;
  return { every: round(every, CM), deg: round(wayOf(run[0], run[1]), 1) };
}

/** What the beams' taps say: the first beam where it lies, then their run and spacing from two. */
function beamsSaid(
  floor: SteelFloor | undefined,
  corners: readonly GroundPoint[],
  at: GroundPoint,
  pair: readonly [GroundPoint, GroundPoint] | null,
  beamsM: number,
): FloorSaid | null {
  if (pair === null) {
    // One beam: it is the first; the spacing and the run stay as said, else the start and the first edge.
    const [from, to] = corners;
    const deg =
      floor?.beams?.deg ??
      (from === undefined || to === undefined
        ? 0
        : round(wayOf(to.east - from.east, to.north - from.north), 1));
    return { beams: { every: floor?.beams?.every ?? system(beamsM), from: at, deg } };
  }
  const run = beamsRun(corners, ...pair);
  return run === null ? null : { beams: { every: person(run.every), from: pair[0], deg: run.deg } };
}

/** What two ribs tapped side by side say: one of them, then their spacing along the eave. */
function ribsSaid(
  at: GroundPoint,
  pair: readonly [GroundPoint, GroundPoint] | null,
  along: (at: GroundPoint) => number,
): FloorSaid | null {
  if (pair === null) return { ribAt: at };
  const [a, b] = pair;
  const ribM = round(Math.abs(along(b) - along(a)), MM_PER_M);
  if (ribM < STEEL_RIB_M.min || ribM > STEEL_RIB_M.max) return null;
  return { ribAt: a, ribM: person(ribM) };
}

/** How many marks a floor keeps of a kind of tap that adds one each time; `null` for a kind that sets one. */
function marksOn(tap: SteelTap, floor: SteelFloor | undefined): number | null {
  switch (tap) {
    case 'drains':
      return floor?.drains?.length ?? 0;
    case 'joints':
      return floor?.joints?.length ?? 0;
    case 'ends':
      return floor?.ends?.length ?? 0;
    default:
      return null;
  }
}

/**
 * What a run of taps on roof `roof` came to (`steelTapped`): the first of a line waits for its second;
 * a tap kept writes the floor (the same design where it changed nothing); or it was refused, and why.
 */
export type SteelTapped =
  | { readonly kind: 'waits' }
  /** The design with the tap kept; `null` past the floors a design holds (the design is full). */
  | { readonly kind: 'kept'; readonly document: StudioDocument | null }
  | { readonly kind: 'refused'; readonly refusal: SteelTapRefusal };

/** What the newest tap of a run says of its roof's floor; `null` where two taps are not neighbours. */
function tapSaid(
  document: StudioDocument,
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  facts: { readonly tap: SteelTap; readonly roof: number; readonly at: GroundPoint },
  taps: readonly GroundPoint[],
  market: SteelMarketFacts,
): FloorSaid | null {
  const { tap, roof, at } = facts;
  const held = document.roofs[roof];
  const floor = held === undefined ? undefined : floorOn(document, held.id);
  const corners = held?.corners ?? [];
  const pair = steelTapPair(tap, taps);
  switch (tap) {
    case 'screws': {
      const { side, p } = sideAt(scene, document, roof, at);
      const every = floor?.lowBars?.every ?? system(market.sheetPurlinsM);
      return { lowBars: { every, from: Math.max(0, round(upOf(side, p), CM)) } };
    }
    case 'beams': {
      // A roof said to be like a stone slab starts at a stone slab's beams, as its card does.
      const material = held === undefined ? null : roofMaterialLike(held, document.steel?.floors);
      return beamsSaid(floor, corners, at, pair, steelAskStartsOf(market, material).beamsM);
    }
    case 'ribs':
      return ribsSaid(at, pair, (one) => {
        const { side, p } = sideAt(scene, document, roof, one);
        return alongOf(side, p);
      });
    case 'lap':
      return { lapAt: at };
    case 'rib':
      return { ribAt: at };
    case 'drains':
      return { drains: [...(floor?.drains ?? []), at] };
    case 'joints':
      return pair === null ? null : { joints: [...(floor?.joints ?? []), pair] };
    case 'ends':
      return pair === null ? null : { ends: [...(floor?.ends ?? []), pair] };
  }
}

/**
 * The newest of a run of taps on roof `roof` written on its floor, the taps already snapped
 * (`steelTapSnapped`), the newest last. A roof that keeps the most drains, joints or house ends a floor
 * takes refuses one more, even the first tap of a line; two taps too near or too far apart to be
 * neighbours are refused too. A tap on a drain already set writes nothing.
 */
export function steelTapped(
  document: StudioDocument,
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  facts: { readonly tap: SteelTap; readonly roof: number; readonly taps: readonly GroundPoint[] },
  market: SteelMarketFacts,
): SteelTapped {
  const { tap, roof, taps } = facts;
  const id = document.roofs[roof]?.id;
  const at = taps.at(-1);
  if (id === undefined || at === undefined) return { kind: 'kept', document };
  const floor = floorOn(document, id);
  const near = (one: GroundPoint) =>
    Math.hypot(one.east - at.east, one.north - at.north) < SAME_DRAIN_M;
  // A second tap on a drain sets no second one in its place: nothing is written.
  if (tap === 'drains' && floor?.drains?.some(near) === true) return { kind: 'kept', document };
  const marks = marksOn(tap, floor);
  if (marks !== null && marks >= STEEL_FLOOR_MARKS_MAX)
    return { kind: 'refused', refusal: { why: 'most', most: STEEL_FLOOR_MARKS_MAX } };
  if (steelTapWaits(tap, taps.length)) return { kind: 'waits' };
  const said = tapSaid(document, scene, { tap, roof, at }, taps, market);
  if (said === null) return { kind: 'refused', refusal: { why: 'apart' } };
  return { kind: 'kept', document: steelFloorsSaid(document, [id], said) };
}
