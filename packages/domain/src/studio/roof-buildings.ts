import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { roofFormOf } from './roof-built';
import { type EditRefusal, faultOf } from './roof-check';
import { belongsTo, roofWithItsParts, standsOn } from './roof-kind';
import type { RoofFacts } from './roof-levels';
import { roofPlaced, roofToCentimetre } from './roof-move';
import { EDGE_SLACK_M, outlinesApart, SAME_BUILDING_M } from './roof-touch';
import type { RoofDataRead } from './site-heights';

/**
 * The drawn buildings LiDAR moves: roofs on the ground whose outlines touch, within
 * 30 cm, are one building — a tap lights it whole, and a move takes it by one shift, so its
 * roofs never tear apart along the edge they share. What stands on a roof, or is part of it, goes
 * with that roof.
 */

export interface DrawnBuilding {
  /** Its roofs on the ground, by index, in the order they were drawn: the chip names them. */
  readonly roofs: readonly number[];
  /** Every roof that moves with it — those, and what stands on them or is part of them. */
  readonly members: readonly number[];
}

const onTheGround = (document: StudioDocument, roof: Roof) =>
  standsOn(document, roof) === null && belongsTo(document, roof) === null;

/** The design's buildings, in the order of their first roof. */
export function buildingsOf(document: StudioDocument): readonly DrawnBuilding[] {
  const ground = document.roofs.flatMap((roof, i) => (onTheGround(document, roof) ? [i] : []));
  const up = new Map(ground.map((i) => [i, i]));
  const top = (i: number): number => {
    const parent = up.get(i) ?? i;
    if (parent === i) return i;
    const root = top(parent);
    up.set(i, root);
    return root;
  };
  ground.forEach((a, at) => {
    for (const b of ground.slice(at + 1)) {
      const one = document.roofs[a]?.corners ?? [];
      const other = document.roofs[b]?.corners ?? [];
      if (outlinesApart(one, other) <= SAME_BUILDING_M + EDGE_SLACK_M) up.set(top(b), top(a));
    }
  });
  const by = new Map<number, number[]>();
  for (const i of ground) by.set(top(i), [...(by.get(top(i)) ?? []), i]);
  return [...by.values()].map((roofs) => ({
    roofs,
    members: [...new Set(roofs.flatMap((i) => roofWithItsParts(document, i)))].sort(
      (a, b) => a - b,
    ),
  }));
}

/** The building a roof is part of; `null` for no roof of the design. */
export function buildingOfRoof(
  buildings: readonly DrawnBuilding[],
  roof: number,
): DrawnBuilding | null {
  return buildings.find((building) => building.members.includes(roof)) ?? null;
}

/** A roof's top is one height only when it is flat: a sloped one is a slope, never one number. */
export function roofIsFlat(roof: Roof, facts: RoofFacts): boolean {
  return roofFormOf(roof, facts).shape === 'flat';
}

/** Where the scan sees one building: the shift that puts it there, and its roofs' reads there. */
export interface BuildingScanFit {
  /** `null`: no shift does better than where it stands, or the scan sees it past the reach. */
  readonly shift: GroundPoint | null;
  /**
   * The scan sees the building farther off than the reach (`SCAN_REACH_M`): the system leaves it be,
   * since its reads where it stands are not of its building.
   */
  readonly beyondReach: boolean;
  /**
   * The share of the building that lies on a scan building at its shift (or where it stands), 0 to
   * 1: a sure fit needs 90 % (`sureShiftOf`).
   */
  readonly cover: number;
  /** What the scan reads in each of its roofs at that place (or where it stands), by roof id. */
  readonly reads: Readonly<Record<string, RoofDataRead>>;
  /** The scan's low and high in each of its roofs there, above its ground, by roof id. */
  readonly ranges: Readonly<Record<string, { readonly lowM: number; readonly highM: number }>>;
}

/**
 * Several roofs moved together by `by` metres east and north (LiDAR's drag and arrows): each with
 * what stands on it or is part of it, each carried once, kept to the centimetre — so a building's
 * roofs never tear apart along an edge they share. The first thing wrong with a moved roof comes
 * back with it.
 */
export function roofsMoved(
  document: StudioDocument,
  roofIndices: readonly number[],
  by: GroundPoint,
): { readonly document: StudioDocument; readonly fault: EditRefusal | null } {
  const going = new Set(roofIndices.flatMap((index) => roofWithItsParts(document, index)));
  const place = (c: GroundPoint) => ({ east: c.east + by.east, north: c.north + by.north });
  const roofs = document.roofs.map((roof, i) =>
    going.has(i) ? roofToCentimetre(roofPlaced(roof, place)) : roof,
  );
  const fault =
    [...going].map((i) => faultOf(roofs[i]?.corners ?? [])).find((one) => one !== null) ?? null;
  return { document: { ...document, roofs }, fault };
}

/**
 * The studio's magnet on a drag in LiDAR: picked roofs dragged within this
 * of where the scan sees their building are pulled onto it — the scan's edges are soft over about a
 * metre, so a nearer reach would never catch.
 */
export const SCAN_PULL_M = 1;

/**
 * A drag of `by` metres, with the magnet on, pulled onto `fit` (where the scan sees the building,
 * from where it stands) when it comes within reach: then it is on the scan.
 */
export function draggedOntoScan(
  by: GroundPoint,
  fit: GroundPoint | null,
  magnet: boolean,
): { readonly by: GroundPoint; readonly onScan: boolean } {
  if (!magnet || fit === null) return { by, onScan: false };
  const near = Math.hypot(by.east - fit.east, by.north - fit.north) <= SCAN_PULL_M;
  return near ? { by: fit, onScan: true } : { by, onScan: false };
}
