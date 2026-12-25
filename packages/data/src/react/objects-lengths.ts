import {
  fullSpanOf,
  type GuideSpan,
  type LengthTyped,
  lengthTyped,
  type MeasurementSystem,
  type ObjectBox,
  type ObjectNumber,
  type ObjectSide,
  type ObjectSpot,
  objectNumberEnds,
  objectPlanSize,
  objectPulled,
  objectSideLengths,
  objectSpotAt,
  offParapets,
  type RoofScene,
  ringSides,
} from '@raylinea/domain';
import type { HoverSpot } from './objects-screen-of';
import type { ObjectLengthShown, ObjectShown } from './objects-screen-view';

/**
 * The lengths to the two nearest sides of the thing in hand (frames 7, 10 and 22): the
 * copy that waits to be placed, the thing dragged or the thing picked. On a roof they run to its
 * walls' inner faces and its open edges; on the ground, to the houses' walls.
 */

/** No length to draw: one list for every render. */
const NO_LENGTHS: readonly ObjectLengthShown[] = [];

/**
 * What a thing on `roof` measures to: the roof's own edges and holes, and each of its walls' faces;
 * on the ground (`null`), every roof's outline.
 */
export function objectSidesOf(scene: RoofScene, roof: number | null): readonly ObjectSide[] {
  return scene.prisms.flatMap((prism) => {
    if (roof === null) return prism.part === 'body' ? ringSides(prism.outer) : [];
    if (prism.roof !== roof || (prism.part !== 'body' && prism.part !== 'parapet')) return [];
    return [prism.outer, ...prism.holes].flatMap(ringSides);
  });
}

/** The thing whose lengths show: the copy waiting to be placed, else the placed thing picked. */
const inHandOf = (shown: readonly ObjectShown[]): ObjectShown | undefined =>
  shown.find((thing) => thing.id === 'ghost') ??
  shown.find((thing) => thing.ring === 'picked' && !thing.id.startsWith('found:'));

/** A drawn thing's box on the plan, which its gaps are measured from. */
export function boxOf(thing: ObjectShown): ObjectBox {
  const plan = objectPlanSize(thing);
  return {
    at: thing.at,
    halfWidth: plan.width / 2,
    halfDepth: plan.depth / 2,
    turnDeg: thing.turnDeg,
  };
}

export function objectLengthsOf(
  shown: readonly ObjectShown[],
  scene: RoofScene,
): readonly ObjectLengthShown[] {
  const thing = inHandOf(shown);
  // A neighbour's block stands on its own outline: it has no gap to measure.
  if (thing === undefined || thing.outline !== null) return NO_LENGTHS;
  return objectSideLengths(boxOf(thing), objectSidesOf(scene, thing.roof)).map((length) => ({
    ...length,
    upM: thing.footM,
  }));
}

/**
 * A spot pulled flush to the walls and edges within `reachM` (`objectPulled`), still on the roof or
 * the ground it was read on; where the pull would take it off that, it stays as read. A spot over a
 * roof's parapet is pulled from that wall's inner face.
 */
export function spotPulled(
  scene: RoofScene,
  spot: ObjectSpot,
  box: Omit<ObjectBox, 'at'>,
  reachM: number,
): HoverSpot {
  const read = { ...spot.at, roof: spot.roof, up: spot.upM, guides: [] };
  const at = spot.roof === null ? spot.at : offParapets(scene, spot.roof, spot.at);
  const pull = objectPulled({ ...box, at }, objectSidesOf(scene, spot.roof), reachM);
  if (pull.guides.length === 0) return read;
  const there = objectSpotAt(scene, () => pull.at);
  if (there === null || there.roof !== spot.roof) return read;
  return { ...there.at, roof: there.roof, up: there.upM, guides: pull.guides };
}

/** No guide to draw: one list for every render. */
const NO_GUIDES: readonly GuideSpan[] = [];

/** The guides of the walls and edges the thing in hand is pulled flush to, right across the map. */
export function objectGuidesOf(spot: HoverSpot | null): readonly GuideSpan[] {
  return spot === null || spot.guides.length === 0 ? NO_GUIDES : spot.guides.map(fullSpanOf);
}

/** A gap's slider: from nothing to 5 m, or twice the gap where that is more, in 5 cm steps. */
const GAP_SLIDE_MAX_M = 5;
const GAP_STEP_M = 0.05;
/** A gap typed past the slider: up to a long site's run. */
const GAP_TYPED_MAX_M = 200;

export function objectGapSlide(metres: number) {
  return { min: 0, max: Math.max(GAP_SLIDE_MAX_M, Math.ceil(metres * 2)), step: GAP_STEP_M };
}

/** A gap as its box takes it. */
export function objectGapTyped(metres: number, units: MeasurementSystem): LengthTyped {
  return lengthTyped(metres, { min: 0, max: GAP_TYPED_MAX_M }, units);
}

/** A sheet number as its box takes it: a length inside what the wire takes. */
export function objectNumberTyped(
  number: ObjectNumber,
  metres: number,
  units: MeasurementSystem,
): LengthTyped {
  const [min, max] = objectNumberEnds(number);
  return lengthTyped(metres, { min, max }, units);
}
