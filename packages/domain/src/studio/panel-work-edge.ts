import type { GroundPoint } from './ground';
import { insideRings } from './panel-quads';
import { edgeInOf } from './panel-room';
import { seenAlong } from './panel-stand';
import { edgeNear, edgesAt, stripBeside } from './panel-work-ground';
import { type Found, found, type Read, usableShapes } from './panel-work-read';
import type { FaceEdge } from './roof-faces';
import { roofKindOf, standsOn } from './roof-kind';
import { shapeOf, shared, without } from './roof-polygons';
import type { SceneFace } from './roof-scene';

/** An empty place past the ground panels may use: a wall, the photo's spare, the edge gap. */

/** A roof that stands on this one, whose wall the place lies beside; on a sloped side its own block says it. */
function wallBeside({ work, asked, room }: Read, farM: number): Found | null {
  if (room.side !== null) return null;
  const { document, panel } = work.input;
  const walls = document.roofs.filter(
    (other) => standsOn(document, other) === room.roof && roofKindOf(other) !== 'open_shed',
  );
  const near = walls
    .map((other) => ({ other, edge: edgeNear(asked.at, other.corners) }))
    .sort((a, b) => a.edge.far - b.edge.far)[0];
  if (near === undefined || near.edge.far >= farM) return null;
  const { ring } = stripBeside(near.edge, asked.at, room.usable);
  return found({ kind: 'wall', roof: near.other.id, gapM: panel.wallGapM }, [shapeOf(ring)]);
}

/**
 * The edge that keeps panels off the place: the one whose own gap reaches farthest over it, not always the
 * nearest, for a fold in a curved roof keeps none. `nearM`: how far the nearest of all is.
 */
function keepingEdge(
  { work, asked, room, roof }: Read,
  face: SceneFace | null | undefined,
  inner: readonly (readonly GroundPoint[])[],
) {
  const inOf = edgeInOf(work.input, room.roof, roof);
  const along = seenAlong(work.input.facts, room.ground.slopeDeg);
  const edgesOn = (ring: readonly GroundPoint[], kindOf: (side: number) => FaceEdge) =>
    edgesAt(asked.at, ring).map((each) => {
      const kind = kindOf(each.side);
      const gapM = inOf(each.from, each.to, kind, along);
      // An edge with no gap of its own keeps no panel off.
      return { ...each, kind, past: gapM > 0 ? each.far - gapM : Number.POSITIVE_INFINITY };
    });
  const edges = [
    ...edgesOn(face?.corners ?? roof.corners, (side) => face?.edges[side] ?? 'eave'),
    ...inner.flatMap((ring) => edgesOn(ring, () => 'wall')),
  ];
  return {
    edge: edges.reduce((best, each) => (each.past < best.past - 1e-9 ? each : best)),
    nearM: Math.min(...edges.map(({ far }) => far)),
  };
}

/** Outside the ground panels may use: the edge gap, the photo's spare, or a wall on the roof. */
export function besideEdge(read: Read): Found | null {
  const { work, asked, room, roof } = read;
  const { at, reachM } = asked;
  if (insideRings(at, room.usable)) return null;
  const { document, panel, scene } = work.input;
  const face =
    room.side === null ? null : scene.faces.filter((each) => each.roof === room.roof)[room.side];
  const inner = [
    ...(face?.holes ?? []),
    ...document.roofs
      .filter((each) => roofKindOf(each) === 'hole' && each.partOf === roof.id)
      .map((each) => each.corners),
  ];
  const { edge, nearM } = keepingEdge(read, face, inner);
  const wall = wallBeside(read, nearM);
  if (wall !== null) return wall;
  const strip = stripBeside(edge, at, room.usable);
  const within = shared([shapeOf(strip.ring)], [shapeOf(face?.corners ?? roof.corners)]) ?? [];
  const above = document.roofs
    .filter((each) => standsOn(document, each) === room.roof)
    .map((each) => shapeOf(each.corners));
  const lit = without(within, [...usableShapes(room), ...above]) ?? within;
  const outline = edgeNear(middleOf(edge.from, edge.to), roof.corners);
  const traced = outline.far < ON_OUTLINE_M && roof.edges[outline.side] === 'traced';
  if (traced && edge.far >= strip.deepM - panel.photoSpareM - reachM) {
    return found({ kind: 'photo', side: outline.side, spareM: panel.photoSpareM }, lit);
  }
  const { kind } = edge;
  const gapM = edgeInOf(work.input, room.roof, roof, true)(edge.from, edge.to, kind);
  const fixed = outline.far >= ON_OUTLINE_M && INSIDE.has(kind);
  return found({ kind: 'edge', gapM, fixed }, lit);
}
/** The edges inside a roof. */
const INSIDE: ReadonlySet<FaceEdge> = new Set(['ridge', 'hip', 'valley']);
/** An edge this near the roof's outline is a side of it, in metres. */
const ON_OUTLINE_M = 0.05;

const middleOf = (a: GroundPoint, b: GroundPoint): GroundPoint => ({
  east: (a.east + b.east) / 2,
  north: (a.north + b.north) / 2,
});
