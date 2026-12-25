import type { Roof } from './document';
import type { GroundPoint } from './ground';
import { innerPoint, pointInside, roofArea, roofsOverlap } from './roof-shape';

/** Where a typed roof's rectangle goes (`roof-type.ts`): its place, fixed as the card opens, and its corners. */

/** Which side of a roof a typed roof goes, in the order tried. */
export const TYPED_SIDES = ['east', 'south', 'west', 'north'] as const;
export type TypedSide = (typeof TYPED_SIDES)[number];

/** Where the typed rectangle grows from: round the pin, on a roof, or against one side of a roof. */
export type TypedPlace =
  | { readonly kind: 'pin' }
  /** On roof `roof`, round this point of it, or as near as it stands clear: a stair room. */
  | { readonly kind: 'on'; readonly roof: number; readonly at: GroundPoint }
  | { readonly kind: 'beside'; readonly roof: number; readonly side: TypedSide };

interface Box {
  readonly minE: number;
  readonly maxE: number;
  readonly minN: number;
  readonly maxN: number;
}

function boxOf(corners: readonly GroundPoint[]): Box {
  const easts = corners.map((c) => c.east);
  const norths = corners.map((c) => c.north);
  return {
    minE: Math.min(...easts),
    maxE: Math.max(...easts),
    minN: Math.min(...norths),
    maxN: Math.max(...norths),
  };
}

/** A rectangle from its south-west corner, anticlockwise: the length east, the width north. */
function rectangle(west: number, south: number, length: number, width: number): GroundPoint[] {
  return [
    { east: west, north: south },
    { east: west + length, north: south },
    { east: west + length, north: south + width },
    { east: west, north: south + width },
  ];
}

const roundPoint = ({ east, north }: GroundPoint, length: number, width: number) =>
  rectangle(east - length / 2, north - width / 2, length, width);

/** How many spots across a roof are tried for a stair room, each way. */
const SPOTS_ACROSS = 40;

/** A point, then spots all over a roof, the nearest to that point first. */
function spotsFrom(from: GroundPoint, corners: readonly GroundPoint[]): GroundPoint[] {
  const { minE, maxE, minN, maxN } = boxOf(corners);
  const share = (low: number, high: number, k: number) => low + ((high - low) * k) / SPOTS_ACROSS;
  const spots = Array.from({ length: (SPOTS_ACROSS + 1) ** 2 }, (_, i) => ({
    east: share(minE, maxE, i % (SPOTS_ACROSS + 1)),
    north: share(minN, maxN, Math.floor(i / (SPOTS_ACROSS + 1))),
  }));
  const far = (at: GroundPoint) => Math.hypot(at.east - from.east, at.north - from.north);
  return [from, ...spots.sort((a, b) => far(a) - far(b))];
}

/**
 * The middle of a rectangle that stands whole on its roof and clear of what is there, as near its place as
 * there is one: as it grows it slides off what it would run into. `null` where no spot has the room.
 */
function freeOn(
  place: Extract<TypedPlace, { kind: 'on' }>,
  roofs: readonly Roof[],
  length: number,
  width: number,
): GroundPoint | null {
  const under = roofs[place.roof];
  if (under === undefined) return null;
  const others = roofs.filter((other) => other !== under);
  const free = spotsFrom(place.at, under.corners).find((at) => {
    const corners = roundPoint(at, length, width);
    return corners.every((c) => pointInside(c, under.corners)) && clear(corners, others);
  });
  return free ?? null;
}

/** The rectangle's corners at its place, `length` east–west and `width` north–south. */
export function typedCorners(
  place: TypedPlace,
  roofs: readonly Roof[],
  length: number,
  width: number,
): GroundPoint[] {
  if (place.kind === 'on') {
    return roundPoint(freeOn(place, roofs, length, width) ?? place.at, length, width);
  }
  const against = place.kind === 'beside' ? roofs[place.roof] : undefined;
  if (place.kind === 'pin' || against === undefined) {
    return rectangle(-length / 2, -width / 2, length, width);
  }
  const box = boxOf(against.corners);
  const midE = (box.minE + box.maxE) / 2;
  const midN = (box.minN + box.maxN) / 2;
  switch (place.side) {
    case 'east':
      return rectangle(box.maxE, midN - width / 2, length, width);
    case 'west':
      return rectangle(box.minE - length, midN - width / 2, length, width);
    case 'south':
      return rectangle(midE - length / 2, box.minN - width, length, width);
    default:
      return rectangle(midE - length / 2, box.maxN, length, width);
  }
}

function clear(corners: readonly GroundPoint[], roofs: readonly Roof[]): boolean {
  return !roofs.some((roof) => roofsOverlap(corners, roof.corners));
}

/**
 * Where a typed roof of the start size goes, fixed when the card opens: on the pin when it fits
 * there; else beside the roof in the way, on its first side where it fits (east first).
 */
export function typedPlaceOf(roofs: readonly Roof[], length: number, width: number): TypedPlace {
  const pin: TypedPlace = { kind: 'pin' };
  const atPin = typedCorners(pin, roofs, length, width);
  const inWay = roofs.findIndex((roof) => roofsOverlap(atPin, roof.corners));
  if (inWay === -1) return pin;
  for (const side of TYPED_SIDES) {
    const place: TypedPlace = { kind: 'beside', roof: inWay, side };
    if (clear(typedCorners(place, roofs, length, width), roofs)) return place;
  }
  return { kind: 'beside', roof: inWay, side: 'east' };
}

/**
 * Where a stair room's rectangle opens: on the biggest roof that stands on no other, as near its middle as
 * it stands whole on it and clear of what is there; at its middle where no spot has the room.
 */
export function placeOnRoof(
  roofs: readonly Roof[],
  length: number,
  width: number,
): TypedPlace | null {
  const own = roofs.filter((roof) => roof.on === undefined && roof.partOf === undefined);
  const [first, ...rest] = own;
  if (first === undefined) return null;
  const biggest = rest.reduce((a, b) => (roofArea(b.corners) > roofArea(a.corners) ? b : a), first);
  const middle = {
    kind: 'on',
    roof: roofs.indexOf(biggest),
    at: innerPoint(biggest.corners),
  } as const;
  return { ...middle, at: freeOn(middle, roofs, length, width) ?? middle.at };
}
