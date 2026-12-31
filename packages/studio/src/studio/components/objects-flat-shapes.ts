import type { ObjectShown } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import { BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry } from 'three';

/**
 * The flat top view's shapes (`StudioObjectsFlat`): each thing's footprint on the plan, and many
 * footprints merged into one geometry or one set of segments, so they cost one draw.
 */

const HALF = 0.5;
const HALF_TURN_DEG = 180;
const CIRCLE_SIDES = 40;
/** An outline needs three corners to hold an area. */
const AREA_CORNERS = 3;
/** A point of a geometry: east, up and south. */
const AXES = 3;

/**
 * Its footprint on the plan: a neighbour's outline; else its width by its depth, turned as its
 * model is (`StudioObjects`' `matrixOf`) — an ellipse for a kind round in plan, else a rectangle.
 */
export function footprintOf(thing: ObjectShown): GroundPoint[] {
  const { at } = thing;
  if (thing.outline !== null && thing.outline.length >= AREA_CORNERS) return [...thing.outline];
  const rad = (-thing.turnDeg * Math.PI) / HALF_TURN_DEG;
  const w = thing.width * HALF;
  const d = thing.depth * HALF;
  const local: [number, number][] = thing.roundInPlan
    ? Array.from({ length: CIRCLE_SIDES }, (_, i) => {
        const a = (2 * Math.PI * i) / CIRCLE_SIDES;
        return [w * Math.cos(a), d * Math.sin(a)];
      })
    : [
        [-w, -d],
        [w, -d],
        [w, d],
        [-w, d],
      ];
  return local.map(([e, n]) => ({
    east: at.east + e * Math.cos(rad) - n * Math.sin(rad),
    north: at.north + e * Math.sin(rad) + n * Math.cos(rad),
  }));
}

/**
 * Its footprint in the flat top view: a pole's small base, for its depth is the span of its wires
 * (drawn as one line through its line's poles); every other thing its footprint.
 */
export function flatFootprintOf(thing: ObjectShown): GroundPoint[] {
  const { plan } = thing;
  if (plan.width === thing.width && plan.depth === thing.depth) return footprintOf(thing);
  return footprintOf({ ...thing, ...plan, roundInPlan: true, outline: null });
}

/** Every footprint of one look in one geometry: one draw for them all, however many there are. */
export function mergedFills(footprints: readonly (readonly GroundPoint[])[]): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const corners of footprints) {
    const shape = new Shape();
    corners.forEach((p, i) => {
      if (i === 0) shape.moveTo(p.east, p.north);
      else shape.lineTo(p.east, p.north);
    });
    shape.closePath();
    const part = new ShapeGeometry(shape);
    const base = positions.length / AXES;
    positions.push(...(part.getAttribute('position').array as Float32Array));
    for (const index of part.getIndex()?.array ?? []) indices.push(base + index);
    part.dispose();
  }
  const merged = new BufferGeometry();
  merged.setAttribute('position', new Float32BufferAttribute(positions, AXES));
  merged.setIndex(indices);
  return merged;
}

/** Every edge of these footprints as segments: one draw for them all. */
export function edgeSegments(
  footprints: readonly (readonly GroundPoint[])[],
  upM: number,
): [number, number, number][] {
  const points: [number, number, number][] = [];
  for (const corners of footprints) {
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % corners.length] as GroundPoint;
      points.push([p.east, upM, -p.north], [q.east, upM, -q.north]);
    });
  }
  return points;
}

/** What a thing's footprint and look come from: the merged draw is worked again only when one changes. */
export const drawnKeyOf = (t: ObjectShown): string => {
  const outline =
    t.outline === null ? [] : [t.outline.length, t.outline[0]?.east, t.outline[0]?.north];
  const parts = [
    t.id,
    t.kind,
    t.at.east,
    t.at.north,
    t.width,
    t.depth,
    t.turnDeg,
    t.roundInPlan,
    t.look,
  ];
  return [...parts, t.ring, ...outline].join(',');
};
