import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { acrossSet, objectChanged } from './objects-edit';
import { objectReseated } from './objects-seat';
import type { RoofFacts } from './roof-levels';
import { OBJECT_SIZE_MAX_M, OBJECT_SIZE_MIN_M } from './site-objects';

/**
 * A thing resized by a handle on the map (owner 2026-12-05, the POC's corner
 * handles): a corner pulled grows or shrinks the thing along its own sides while the corner across
 * stays where it stood; a round thing's one handle on its rim sets the width across round its
 * middle. Its turn holds.
 */

/** Which corner a handle is, in the thing's own sides: `across` its width, `along` its depth. */
export interface HandleCorner {
  readonly across: 1 | -1;
  readonly along: 1 | -1;
}

/** The four corners, in the order a thing's footprint walks them. */
export const HANDLE_CORNERS: readonly HandleCorner[] = [
  { across: -1, along: -1 },
  { across: 1, along: -1 },
  { across: 1, along: 1 },
  { across: -1, along: 1 },
];

/** Where a thing stands and how big it is, as the map draws it. */
export interface ThingFrame {
  readonly at: GroundPoint;
  readonly width: number;
  readonly depth: number;
  readonly turnDeg: number;
}

export interface Resized {
  readonly width: number;
  readonly depth: number;
  readonly at: GroundPoint;
}

const HALF = 0.5;
const HALF_TURN_DEG = 180;

const held = (metres: number) => Math.min(OBJECT_SIZE_MAX_M, Math.max(OBJECT_SIZE_MIN_M, metres));

/** The thing's own sides at its turn: a point of the ground in them, and back. */
function sidesOf(thing: ThingFrame) {
  const rad = (-thing.turnDeg * Math.PI) / HALF_TURN_DEG;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    toSides: (p: GroundPoint) => {
      const e = p.east - thing.at.east;
      const n = p.north - thing.at.north;
      return { x: e * cos + n * sin, y: -e * sin + n * cos };
    },
    toGround: (x: number, y: number): GroundPoint => ({
      east: thing.at.east + x * cos - y * sin,
      north: thing.at.north + x * sin + y * cos,
    }),
  };
}

/** The thing with this corner pulled to the pointer: the corner across holds. */
export function resizedFromCorner(
  thing: ThingFrame,
  corner: HandleCorner,
  pointer: GroundPoint,
): Resized {
  const sides = sidesOf(thing);
  const p = sides.toSides(pointer);
  // The corner across, in the thing's own sides.
  const ox = -corner.across * thing.width * HALF;
  const oy = -corner.along * thing.depth * HALF;
  const width = held(corner.across * (p.x - ox));
  const depth = held(corner.along * (p.y - oy));
  const at = sides.toGround(ox + corner.across * width * HALF, oy + corner.along * depth * HALF);
  return { width, depth, at };
}

/** A round thing's width across with its rim pulled to the pointer, round its middle. */
export function resizedFromRim(middle: GroundPoint, pointer: GroundPoint): number {
  return held(2 * Math.hypot(pointer.east - middle.east, pointer.north - middle.north));
}

/** One handle: where it stands on the ground, and the corner it is (`null`: a round thing's rim). */
export interface SizeHandle {
  readonly at: GroundPoint;
  readonly corner: HandleCorner | null;
}

/** A thing's size handles: one at each corner, or one on a round thing's rim, along its width. */
export function sizeHandlesAt(thing: ThingFrame, round: boolean): readonly SizeHandle[] {
  const { toGround } = sidesOf(thing);
  if (round) return [{ at: toGround(thing.width * HALF, 0), corner: null }];
  return HANDLE_CORNERS.map((corner) => ({
    at: toGround(corner.across * thing.width * HALF, corner.along * thing.depth * HALF),
    corner,
  }));
}

/** A round thing's outline, when it becomes a roof: this many corners round its rim. */
const ROUND_OUTLINE_CORNERS = 8;

/**
 * A thing's outline on the ground, to draw a roof on its top (the POC's Convert to rooftop
 * platform): its four corners at its turn, or corners round a round thing's rim.
 */
export function thingOutline(thing: ThingFrame, round: boolean): readonly GroundPoint[] {
  if (!round) return sizeHandlesAt(thing, false).map((handle) => handle.at);
  const { toGround } = sidesOf(thing);
  return Array.from({ length: ROUND_OUTLINE_CORNERS }, (_, i) => {
    const turn = (2 * Math.PI * i) / ROUND_OUTLINE_CORNERS;
    return toGround(thing.width * HALF * Math.cos(turn), thing.depth * HALF * Math.sin(turn));
  });
}

/** What a handle held at this point asks for: the size, and how far the thing's middle moves. */
export function resizedBy(
  thing: ThingFrame,
  corner: HandleCorner | null,
  pointer: GroundPoint,
): { readonly width: number; readonly depth: number; readonly moved: GroundPoint } {
  if (corner === null) {
    const width = resizedFromRim(thing.at, pointer);
    const depth = held((width * thing.depth) / thing.width);
    return { width, depth, moved: { east: 0, north: 0 } };
  }
  const { width, depth, at } = resizedFromCorner(thing, corner, pointer);
  return {
    width,
    depth,
    moved: { east: at.east - thing.at.east, north: at.north - thing.at.north },
  };
}

/**
 * The thing at its new size and middle, both sizes set by a person, each held inside its ends; a
 * round thing keeps one width across, and a middle moved off its roof stands where it now is.
 */
export function objectResized(
  document: StudioDocument,
  id: string,
  { width, depth, at }: Resized,
  facts: RoofFacts,
): StudioDocument {
  return objectChanged(document, id, (object) => {
    const along = { metres: held(depth), setBy: 'person' as const };
    const across = { metres: held(width), setBy: 'person' as const };
    // A middle moved off its roof stands where it now is, as a drag leaves it.
    return objectReseated(document, acrossSet({ ...object, at, depth: along }, across), facts);
  });
}
