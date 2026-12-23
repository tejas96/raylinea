import {
  type GroundPoint,
  panelsOf,
  type Roof,
  type SafetyItem,
  type SafetyKind,
  type StudioDocument,
} from '@raylinea/domain';
import {
  farFromLine,
  houseTurnOf,
  insideRings,
  type RoofStretch,
} from '@raylinea/domain/studio-kernel';
import type { PointerScale } from './roof-step-view';

/** What of Safety lies under a finger, and the area a drag draws. */

/** How near a press must be, in CSS pixels, and at least this much on the ground. */
const FINGER_PX = 26;
const MOUSE_PX = 12;
const LEAST_REACH_M = 0.3;

const reachOf = (scale: PointerScale | undefined): number =>
  Math.max(
    LEAST_REACH_M,
    (scale?.metresPerPixel ?? 0) * (scale?.touch === true ? FINGER_PX : MOUSE_PX),
  );

/** A place on a roof. */
export interface PlaceOn {
  readonly on: string;
  readonly at: GroundPoint;
}

/** The one under a press: a rod, then a line, then the area it lies in. */
export function itemNear(
  document: StudioDocument,
  { on, at }: PlaceOn,
  scale: PointerScale | undefined,
  kinds: readonly SafetyKind[],
): SafetyItem | null {
  const { safety, keepFree } = panelsOf(document);
  const reach = reachOf(scale);
  const near = [
    ...safety.rods.map((rod) => ({
      ...{ id: rod.id, on: rod.on, kind: 'rod' as string },
      far: Math.hypot(rod.at.east - at.east, rod.at.north - at.north),
    })),
    ...safety.lines.map((line) => ({
      ...{ id: line.id, on: line.on, kind: line.kind as string },
      far: farFromLine(at, line.from, line.to),
    })),
  ]
    .filter((one) => one.on === on && one.far <= reach)
    .sort((a, b) => a.far - b.far);
  const first = near.flatMap(({ id, kind }) => {
    const known = kinds.find((one) => one === kind);
    return known === undefined ? [] : [{ kind: known, id }];
  })[0];
  if (first !== undefined) return first;
  const area = kinds.includes('area')
    ? keepFree.find((one) => one.on === on && insideRings(at, [one.corners]))
    : undefined;
  return area === undefined ? null : { kind: 'area', id: area.id };
}

/** The stretch of an edge nearest a press. */
export function stretchNear(
  stretches: readonly RoofStretch[],
  { on, at }: PlaceOn,
  scale: PointerScale | undefined,
): RoofStretch | null {
  const near = stretches
    .filter((stretch) => stretch.on === on)
    .map((stretch) => ({ stretch, far: farFromLine(at, stretch.from, stretch.to) }))
    .sort((a, b) => a.far - b.far)[0];
  return near !== undefined && near.far <= reachOf(scale) ? near.stretch : null;
}

const RADIANS = Math.PI / 180;

/** The area between two places, its sides along the roof's own walls. */
export function areaRing(
  roof: Roof | undefined,
  from: GroundPoint,
  to: GroundPoint,
): readonly GroundPoint[] {
  const turn = houseTurnOf(roof?.corners ?? [], 180) * RADIANS;
  const along = { east: Math.cos(turn), north: -Math.sin(turn) };
  const back = { east: -Math.sin(turn), north: -Math.cos(turn) };
  const by = { east: to.east - from.east, north: to.north - from.north };
  const u = by.east * along.east + by.north * along.north;
  const v = by.east * back.east + by.north * back.north;
  const at = (a: number, b: number): GroundPoint => ({
    east: from.east + along.east * a + back.east * b,
    north: from.north + along.north * a + back.north * b,
  });
  return [at(0, 0), at(u, 0), at(u, v), at(0, v)];
}
