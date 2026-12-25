import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { roofOverhangM } from './roof-built';
import { movedIn } from './roof-cuts';
import type { BuiltFace } from './roof-faces';
import { carvedOutOf, roofKindOf, roofSidesOf, standsOn } from './roof-kind';
import { type RoofFacts, roofFloorM, roofHasWalls, roofOwnHeightM, roofTopsM } from './roof-levels';
import { roofSkinOf } from './roof-look';
import type { EdgeStretch } from './roof-open-edges';
import { type FlatShape, farFromEdge, shapeOf, shared, without } from './roof-polygons';
import type { RoofLevel, RoofScene, ScenePrism, SceneWall } from './roof-scene';
import { parapetPrisms } from './roof-scene-parapets';
import { type SlopedTop, slopedTops } from './roof-scene-slopes';
import { rimOf, wallsToRoof } from './roof-scene-walls';
import { between, cornerAfter, cornerBefore, pointInside } from './roof-shape';
import { farFrom } from './roof-sight';
import { across, dot, unit } from './roof-snap-lines';
import { type RoofsWorked, roofsWorked } from './roof-worked';

/**
 * The 3D model of a design's roofs, built from what the kernel knows: each
 * roof stands on the top of the roof under it; a hole is open down to the floor below, with its
 * walls; an open shed is a sheet on posts; a sloped roof wears its faces, with a wall under each
 * gable end; parapets stand side by side, split where a side splits.
 */

/** An open shed's sheet and its posts, in metres. */
const SHEET_M = 0.06;
const POST_M = 0.12;
/** A post stands this far in from the shed's corner, so it stands inside a parapet under it. */
const POST_IN_M = 0.3;
/** Heights this close are one, in metres. */
const SAME_M = 1e-3;

interface Standing {
  readonly roof: Roof;
  readonly index: number;
  readonly footM: number;
  readonly topM: number;
}

function prismsOf(shapes: readonly FlatShape[], solid: Omit<ScenePrism, 'outer' | 'holes'>) {
  return shapes.map((shape): ScenePrism => ({ ...solid, outer: shape.outer, holes: shape.holes }));
}

/**
 * A flat roof's walls and top, with its holes and separate parts cut out, and the floor each hole
 * is open down to.
 */
function flatBody(document: StudioDocument, facts: RoofFacts, at: Standing): ScenePrism[] {
  const { roof, index, footM, topM } = at;
  const carved = carvedOutOf(document, roof);
  const holes = carved.filter((part) => roofKindOf(part) === 'hole');
  const whole = [shapeOf(roof.corners)];
  const cut =
    without(
      whole,
      carved.map((part) => shapeOf(part.corners)),
    ) ?? whole;
  const body = prismsOf(cut, { roof: index, part: 'body', footM, topM, top: 'roof' });
  const floors = holes.flatMap((hole) => {
    const floorM = roofFloorM(document, document.roofs.indexOf(hole), facts);
    if (floorM - footM < SAME_M) return [];
    const ground = shared([shapeOf(hole.corners)], whole) ?? [];
    return prismsOf(ground, { roof: index, part: 'floor', footM, topM: floorM, top: 'plain' });
  });
  return [...body, ...floors];
}

/**
 * A sloped roof's walls up to its low edge, inside its overhang, with no top of their own, and over
 * that edge up to its faces (`wallsToRoof`). A side that another roof meets has no overhang: the
 * wall stands at the outline there, against that roof. A roof too small to keep its overhang keeps
 * its walls at its outline.
 */
function slopedWalls(
  at: Standing,
  facts: RoofFacts,
  stretches: readonly (readonly EdgeStretch[])[],
  faces: readonly BuiltFace[],
): {
  readonly prisms: ScenePrism[];
  readonly walls: SceneWall[];
  /** The lines the walls stand on, and the most any side stands in from the outline. */
  readonly rings: readonly (readonly GroundPoint[])[];
  readonly reachM: number;
} {
  const own = roofOverhangM(at.roof, facts);
  const sides = roofSidesOf(at.roof);
  const overs = at.roof.corners.map((_, side) => {
    const met = (stretches[side] ?? []).some(
      (each) => each.state !== 'open' && each.other !== null,
    );
    return met ? 0 : (sides[side]?.overhangM ?? own);
  });
  const moved = overs.some((over) => over > 0) ? movedIn(at.roof.corners, overs) : [];
  const inside = moved.length > 0 ? moved : [at.roof.corners];
  // Above the low edge every side of the walls' line rises on until it meets the roof.
  const walls = wallsToRoof(at.index, at.topM, inside, faces);
  const lines = { rings: inside, reachM: Math.max(0, ...overs) };
  // A roof whose low edge is at its foot has no wall under it: a dormer no higher than its roof.
  if (at.topM - at.footM < SAME_M) return { prisms: [], walls, ...lines };
  const prisms = inside.map(
    (outer): ScenePrism => ({
      roof: at.index,
      part: 'body',
      outer,
      holes: [],
      footM: at.footM,
      topM: at.topM,
      top: 'none',
    }),
  );
  return { prisms, walls, ...lines };
}

/** A post's square on the plan, round a point. */
function postAt(point: GroundPoint): GroundPoint[] {
  const half = POST_M / 2;
  return [
    { east: point.east - half, north: point.north - half },
    { east: point.east + half, north: point.north - half },
    { east: point.east + half, north: point.north + half },
    { east: point.east - half, north: point.north + half },
  ];
}

/**
 * An open shed's posts: one in from each corner, down to the roof it stands on where the post
 * stands on that roof, else down to the ground.
 */
function posts(document: StudioDocument, at: Standing, underTopM: number): ScenePrism[] {
  const under = standsOn(document, at.roof);
  const below = under === null ? null : (document.roofs[under] ?? null);
  const inside = movedIn(
    at.roof.corners,
    at.roof.corners.map(() => POST_IN_M),
  )[0];
  return (inside ?? at.roof.corners).map((point): ScenePrism => {
    const onRoof = below !== null && pointInside(point, below.corners);
    return {
      roof: at.index,
      part: 'post',
      outer: postAt(point),
      holes: [],
      footM: onRoof ? underTopM : 0,
      topM: at.topM,
      top: 'plain',
    };
  });
}

/** A wall runs along a side when its ends are as far off that side's line as this, in metres. */
const ALONG_M = 0.01;
/**
 * The most overhangs a corner stands in from a side cut off it: 1.4 at a square corner, 2 at one of
 * 60°. Farther in, the line is a needle in a narrowing arm, and that side is the arm's own end.
 */
const CUT_OVERHANGS = 2;

/**
 * The walls' line turns a corner behind this wall at the drip edge. A corner stands in by an
 * overhang off each of its two sides, so it is farther than one from the wall round it. That wall
 * lies past the ends of both sides and within the overhang of both their lines, and it runs along
 * one of them, or cuts the corner off between them. A wall that runs on past the overhang there
 * closes an arm that has no walls' line: it stays.
 */
function roundCorner(
  wall: SceneWall,
  middle: GroundPoint,
  ring: readonly GroundPoint[],
  reachM: number,
): boolean {
  // A corner the line holds twice starts a side that runs no way at all.
  const corners = ring.filter((corner, i) => between(corner, cornerAfter(ring, i)) > SAME_M);
  const ends = [wall.from, wall.to];
  return corners.some((corner, i) => {
    const ways = [cornerBefore(corners, i), cornerAfter(corners, i)].map((end) =>
      unit(corner, end),
    );
    const off = (at: GroundPoint, way: GroundPoint) =>
      dot(at, across(way)) - dot(corner, across(way));
    const past = (at: GroundPoint) => ways.every((way) => dot(at, way) <= dot(corner, way));
    const near = (at: GroundPoint) => ways.every((way) => Math.abs(off(at, way)) <= reachM);
    if (!past(middle) || [middle, ...ends].some((at) => past(at) && !near(at))) return false;
    const along = ways.some((way) => Math.abs(off(wall.from, way) - off(wall.to, way)) < ALONG_M);
    const cut = ends.every(past) && farFrom(corner, wall.from, wall.to) <= CUT_OVERHANGS * reachM;
    return along || cut;
  });
}

/**
 * A wall at the drip edge that the walls' own line takes over: both its ends on one side of the
 * outline, and that line no farther in than the overhang. An arm too narrow to keep a line inside
 * its overhang keeps its wall out at the drip edge.
 */
function takenOver(
  wall: SceneWall,
  corners: readonly GroundPoint[],
  lines: { readonly rings: readonly (readonly GroundPoint[])[]; readonly reachM: number },
): boolean {
  const onOneSide = corners.some((corner, i) => {
    const next = corners[(i + 1) % corners.length] as GroundPoint;
    return farFrom(wall.from, corner, next) < SAME_M && farFrom(wall.to, corner, next) < SAME_M;
  });
  if (!onOneSide) return false;
  const middle = {
    east: (wall.from.east + wall.to.east) / 2,
    north: (wall.from.north + wall.to.north) / 2,
  };
  const reachM = lines.reachM + SAME_M;
  return lines.rings.some(
    (ring) => farFromEdge(middle, ring) <= reachM || roundCorner(wall, middle, ring, reachM),
  );
}

/** One roof's solids and surfaces. A hole draws nothing of its own but its parapets. */
function roofParts(
  document: StudioDocument,
  facts: RoofFacts,
  worked: RoofsWorked,
  at: Standing,
  /** Its faces and standing walls where it slopes, and how far a dormer's low edge is lifted. */
  top: SlopedTop | null,
): RoofScene {
  const kind = roofKindOf(at.roof);
  const stretches = worked.edges[at.index] ?? [];
  const faces = top === null ? [] : (worked.built[at.index]?.faces ?? []);
  const parapets = parapetPrisms(document, at.index, facts, at.topM, stretches, faces);
  const none = { faces: [], walls: [], levels: [], skins: [] };
  if (kind === 'hole') return { ...none, prisms: parapets };
  const sloped = top !== null;
  const surfaces = { faces: top?.faces ?? [], walls: top?.walls ?? [] };
  const stands = roofHasWalls(at.roof) ? [] : posts(document, at, at.footM);
  if (!roofHasWalls(at.roof)) {
    const sheet: ScenePrism[] = sloped
      ? []
      : [
          {
            roof: at.index,
            part: 'sheet',
            outer: at.roof.corners,
            holes: [],
            footM: at.topM - SHEET_M,
            topM: at.topM,
            top: 'roof',
          },
        ];
    return { ...surfaces, levels: [], skins: [], prisms: [...sheet, ...stands, ...parapets] };
  }
  // A dormer's walls stand from its roof's low edge up to its own, lifted, low edge.
  const dormer = kind === 'dormer' && top !== null;
  const walled = dormer ? { ...at, topM: at.footM + top.liftM } : at;
  if (!sloped)
    return {
      ...surfaces,
      levels: [],
      skins: [],
      prisms: [...flatBody(document, facts, at), ...parapets],
    };
  // The walls meet the faces as they stand cut: no wall rises over a part carved out of them.
  const body = slopedWalls(walled, facts, stretches, top.cut);
  // The ends the faces close at the drip edge give way to the walls that meet the roof on their
  // own line: closed out there, an overhang from the walls, they left the building's inside open.
  const inner = surfaces.walls.filter(
    (wall) => wall.kind !== 'end' || !takenOver(wall, at.roof.corners, body),
  );
  const walls = [...inner, ...body.walls];
  return {
    faces: surfaces.faces,
    walls,
    levels: [],
    skins: [],
    prisms: [...body.prisms, ...parapets],
  };
}

/** Where each roof stands and where its top is: above the datum, raised by the ground it stands on. */
function levelsOf(
  document: StudioDocument,
  facts: RoofFacts,
  grounds: readonly number[],
): readonly RoofLevel[] {
  const tops = roofTopsM(document, facts);
  return document.roofs.map((roof, index) => {
    const topM = (tops[index] ?? 0) + (grounds[index] ?? 0);
    const hole = roofKindOf(roof) === 'hole';
    return { footM: hole ? topM : topM - roofOwnHeightM(document, roof, facts), topM };
  });
}

/** The whole design as the 3D scene draws it. */
export function roofSceneOf(
  document: StudioDocument,
  facts: RoofFacts,
  worked: RoofsWorked = roofsWorked(document, facts),
  /**
   * The ground each roof stands on, in order (`roofGroundsOf`, G1): LiDAR and the shade model stand
   * the roofs on the scan's ground; the plain 3D stands them on its flat picture, the datum.
   */
  grounds: readonly number[] = [],
): RoofScene {
  const levels = levelsOf(document, facts, grounds);
  const tops = slopedTops(document, worked, levels);
  const parts = document.roofs.map((roof, index) => {
    const { footM, topM } = levels[index] as RoofLevel;
    const at = { roof, index, footM, topM };
    return roofParts(document, facts, worked, at, tops[index] ?? null);
  });
  return {
    prisms: parts.flatMap((part) => part.prisms),
    faces: parts.flatMap((part) => part.faces),
    walls: parts.flatMap((part) => part.walls),
    levels: document.roofs.map((roof, index) => {
      const level = levels[index] as RoofLevel;
      const eaveM = tops[index]?.eaveM ?? level.topM;
      const faces = worked.built[index]?.faces ?? [];
      return { ...level, ...rimOf(roof.corners, eaveM, faces) };
    }),
    skins: document.roofs.map((roof) => roofSkinOf(roof, document.flatRoofs)),
  };
}
