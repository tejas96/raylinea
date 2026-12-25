import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { farFromLine, insideRings, turnOf } from './panel-quads';
import type { RoofStretch } from './panel-way-edges';
import type { RoofFacts } from './roof-levels';
import {
  type EdgeStretch,
  edgesOf,
  type ParapetNow,
  parapetNow,
  parapetThickM,
} from './roof-open-edges';
import { cornerAfter, cornerBefore } from './roof-shape';

/**
 * Where a rail along a roof's edge is drawn: on the middle of the wall's top where the edge has a wall,
 * else a step in from the edge. The design keeps the rail on the edge itself.
 */

/** With no wall a rail stands this far inside its roof's edge, so it shows beside the edge's own line. */
const RAIL_IN_M = 0.2;
/** An end this near a corner of the outline is at the corner. */
const AT_CORNER_M = 0.05;

export interface RailStand {
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  /** The wall it stands on, over the roof's floor; 0 with none. */
  readonly wallM: number;
}

interface RoofEdges {
  readonly roof: Roof;
  readonly parapet: ParapetNow;
  readonly sides: readonly (readonly EdgeStretch[])[];
}

const apart = (a: GroundPoint, b: GroundPoint) => Math.hypot(b.east - a.east, b.north - a.north);

/** The wall under the middle of a rail; `undefined` where its edge has none. */
function wallUnder({ roof, sides }: RoofEdges, middle: GroundPoint): EdgeStretch | undefined {
  const far = roof.corners.map((corner, i) =>
    farFromLine(middle, corner, cornerAfter(roof.corners, i)),
  );
  const side = far.indexOf(Math.min(...far));
  const corner = roof.corners[side] as GroundPoint;
  const share = apart(corner, middle) / (apart(corner, cornerAfter(roof.corners, side)) || 1);
  return sides[side]?.find(({ wall, from, to }) => wall && from <= share && share <= to);
}

/**
 * How far an end is drawn in along its rail, so that two rails meet at a corner: in at an outer corner,
 * out at an inner one, and not at all along a side.
 */
function endIn(corners: readonly GroundPoint[], end: GroundPoint, inM: number): number {
  const at = corners.findIndex((corner) => apart(corner, end) <= AT_CORNER_M);
  if (at < 0) return 0;
  const [before, here, after] = [
    cornerBefore(corners, at),
    corners[at] as GroundPoint,
    cornerAfter(corners, at),
  ];
  const [ae, an] = [here.east - before.east, here.north - before.north];
  const [be, bn] = [after.east - here.east, after.north - here.north];
  const turn = Math.atan2(ae * bn - an * be, ae * be + an * bn) * turnOf(corners);
  return inM * Math.tan(turn / 2);
}

function standOf(on: RoofEdges, { from, to }: Pick<RoofStretch, 'from' | 'to'>): RailStand {
  const length = apart(from, to);
  if (length === 0) return { from, to, wallM: 0 };
  const middle = { east: (from.east + to.east) / 2, north: (from.north + to.north) / 2 };
  const wall = wallUnder(on, middle);
  const { parapet, roof } = on;
  const half = parapetThickM(parapet) / 2;
  const wallIn = parapet.lengthsMeasured === 'inside' ? -half : half;
  const inM = wall === undefined ? RAIL_IN_M : wallIn;
  const along = { east: (to.east - from.east) / length, north: (to.north - from.north) / length };
  const left = {
    east: middle.east - along.north * RAIL_IN_M,
    north: middle.north + along.east * RAIL_IN_M,
  };
  const inward = insideRings(left, [roof.corners]) ? inM : -inM;
  /** An end drawn: `way` is 1 where the rail runs on from it, -1 where it stops there. */
  const drawn = (end: GroundPoint, way: 1 | -1): GroundPoint => {
    const most = length / 2;
    const go = way * Math.max(-most, Math.min(most, endIn(roof.corners, end, inM)));
    return {
      east: end.east - along.north * inward + along.east * go,
      north: end.north + along.east * inward + along.north * go,
    };
  };
  return { from: drawn(from, 1), to: drawn(to, -1), wallM: wall?.metres ?? 0 };
}

/** Where each of these stretches of edge is drawn, in their order; one whose roof is gone, on its line. */
export function railStandsOf(
  document: StudioDocument,
  facts: RoofFacts,
  lines: readonly RoofStretch[],
): readonly RailStand[] {
  const roofs = new Map<string, RoofEdges>();
  for (const on of new Set(lines.map((line) => line.on))) {
    const index = document.roofs.findIndex(({ id }) => id === on);
    const roof = document.roofs[index];
    if (roof === undefined) continue;
    const parapet = parapetNow(document, roof, facts);
    roofs.set(on, { roof, parapet, sides: edgesOf(document, index, facts) });
  }
  return lines.map((line) => {
    const on = roofs.get(line.on);
    return on === undefined ? { from: line.from, to: line.to, wallM: 0 } : standOf(on, line);
  });
}
