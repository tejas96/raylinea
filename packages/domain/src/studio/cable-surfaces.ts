import type { StudioDocument } from './document';
import { type GroundPoint, ringBox } from './ground';
import { objectsOf } from './objects';
import { thingRing } from './panel-room-blocks';
import { rowSurfaceOf } from './panel-stand';
import { type Plane, planeOf, upOn } from './roof-cuts';
import { carvedOutOf, roofKindOf, standsOn } from './roof-kind';
import { LEVEL_M, roofHasWalls } from './roof-levels';
import type { ModelPoint, RoofScene, ScenePrism } from './roof-scene';
import { turnsLeft } from './roof-scene-parapets';
import { between, pointInside } from './roof-shape';
import { minus, plus } from './wiring-places';

/**
 * What a cable lies on (`T-M05-006`): the tops of the roofs, the walls round them and the ground, as the
 * 3D draws them. A cable never crosses the air, so every point of its way is a point of one of these.
 */

/** The top of a roof where a cable may lie. */
export interface CableFloor {
  /** Its place in the design's roofs. */
  readonly roof: number;
  readonly id: string;
  readonly corners: readonly GroundPoint[];
  readonly topM: number;
  /** What stands on it or is cut out of it: a cable goes round. */
  readonly keeps: readonly (readonly GroundPoint[])[];
  readonly upAt: (at: GroundPoint) => number;
  /** The way its top looks at a place. */
  readonly normalAt: (at: GroundPoint) => ModelPoint;
}

/** One side of a roof's walls, seen from outside. */
export interface CableWall {
  readonly roof: number;
  readonly id: string;
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  readonly lengthM: number;
  /** One metre along it, and one metre out of it. */
  readonly along: GroundPoint;
  readonly out: GroundPoint;
}

export interface CableSurfaces {
  readonly floors: readonly CableFloor[];
  readonly walls: readonly CableWall[];
  /** Where a roof that stands on posts lets a cable down, by its place in the design. */
  readonly posts: ReadonlyMap<number, readonly GroundPoint[]>;
  readonly parapets: ReadonlyMap<number, readonly ScenePrism[]>;
}

/** A thing's outline is kept clear by this much. */
const ROUND_THINGS_M = 0.08;

export const times = ({ east, north }: GroundPoint, by: number): GroundPoint => ({
  east: east * by,
  north: north * by,
});
export const dot = (a: GroundPoint, b: GroundPoint): number => a.east * b.east + a.north * b.north;
export const UP: ModelPoint = { east: 0, north: 0, up: 1 };

const normalOf = ({ b, c }: Plane): ModelPoint => {
  const long = Math.hypot(b, c, 1);
  return { east: -b / long, north: -c / long, up: 1 / long };
};

/** The planes of a roof's top: one that slopes has one a side. */
function topOf(scene: RoofScene, roof: number, topM: number) {
  const faces = scene.faces.filter((face) => face.roof === roof);
  if (faces.length === 0) return { upAt: () => topM, normalAt: () => UP };
  if (faces.length === 1) {
    const plane = planeOf(faces[0]?.corners ?? []);
    const normal = normalOf(plane);
    return { upAt: (at: GroundPoint) => upOn(plane, at), normalAt: () => normal };
  }
  const deckAt = (at: GroundPoint) => rowSurfaceOf({ ...scene, faces }, roof, at).deck;
  return {
    upAt: (at: GroundPoint) => upOn(deckAt(at), at),
    normalAt: (at: GroundPoint) => normalOf(deckAt(at)),
  };
}

function floorOf(document: StudioDocument, scene: RoofScene, roof: number): CableFloor | null {
  const drawn = document.roofs[roof];
  if (drawn === undefined || roofKindOf(drawn) === 'hole') return null;
  const topM = scene.levels[roof]?.topM ?? 0;
  const higher = document.roofs.filter(
    (other, i) =>
      standsOn(document, other) === roof &&
      roofHasWalls(other) &&
      (scene.levels[i]?.topM ?? 0) > topM + LEVEL_M,
  );
  const things = objectsOf(document)
    .filter(({ on }) => on === drawn.id)
    .map((thing) => thingRing(thing, ROUND_THINGS_M));
  const keeps = [...[...higher, ...carvedOutOf(document, drawn)].map((o) => o.corners), ...things];
  return { roof, id: drawn.id, corners: drawn.corners, topM, keeps, ...topOf(scene, roof, topM) };
}

function wallsOf(document: StudioDocument, roof: number): readonly CableWall[] {
  const drawn = document.roofs[roof];
  if (drawn === undefined || !roofHasWalls(drawn)) return [];
  const { corners, id } = drawn;
  const left = turnsLeft(corners) ? 1 : -1;
  return corners.flatMap((from, i): CableWall[] => {
    const to = corners[(i + 1) % corners.length] ?? from;
    const lengthM = between(from, to);
    if (lengthM === 0) return [];
    const along = times(minus(to, from), 1 / lengthM);
    const out = times({ east: along.north, north: -along.east }, left);
    return [{ roof, id, from, to, lengthM, along, out }];
  });
}

function byRoof<Item>(items: readonly { readonly roof: number; readonly item: Item }[]) {
  const by = new Map<number, Item[]>();
  for (const { roof, item } of items) by.set(roof, [...(by.get(roof) ?? []), item]);
  return by;
}

/** The tops, walls, posts and parapets of a design, as its scene draws them. */
export function cableSurfacesOf(document: StudioDocument, scene: RoofScene): CableSurfaces {
  const roofs = document.roofs.map((_, roof) => roof);
  const part = (kind: ScenePrism['part']) => scene.prisms.filter((prism) => prism.part === kind);
  return {
    floors: roofs.flatMap((roof) => floorOf(document, scene, roof) ?? []),
    walls: roofs.flatMap((roof) => wallsOf(document, roof)),
    posts: byRoof(
      part('post').map(({ roof, outer }) => {
        const { west, east, south, north } = ringBox(outer);
        return { roof, item: { east: (west + east) / 2, north: (south + north) / 2 } };
      }),
    ),
    parapets: byRoof(part('parapet').map((item) => ({ roof: item.roof, item }))),
  };
}

/** The highest top under a place that is no higher than `mostM`; `null` over the ground. */
export function floorUnder(
  { floors }: CableSurfaces,
  at: GroundPoint,
  mostM = Number.POSITIVE_INFINITY,
): CableFloor | null {
  let best: CableFloor | null = null;
  for (const floor of floors) {
    if (floor.topM > mostM || (best !== null && floor.topM <= best.topM)) continue;
    if (pointInside(at, floor.corners)) best = floor;
  }
  return best;
}

/** What the parapet at a place of a wall takes: where it starts and ends along `out`, and its height. */
export interface ParapetAt {
  readonly inM: number;
  readonly outM: number;
  readonly highM: number;
}

export function parapetAt(
  { parapets }: CableSurfaces,
  { roof, along, out }: Pick<CableWall, 'roof' | 'along' | 'out'>,
  at: GroundPoint,
): ParapetAt | null {
  for (const { outer, footM, topM } of parapets.get(roof) ?? []) {
    const seen = outer.map((corner) => {
      const by = minus(corner, at);
      return { along: dot(by, along), out: dot(by, out) };
    });
    const alongs = seen.map((each) => each.along);
    const outs = seen.map((each) => each.out);
    const [inM, outM] = [Math.min(...outs), Math.max(...outs)];
    const here = Math.min(...alongs) <= 0 && Math.max(...alongs) >= 0;
    if (here && inM > -THICKEST_M && outM < THICKEST_M) return { inM, outM, highM: topM - footM };
  }
  return null;
}
/** A strip as thick as this across a wall is not that wall's parapet: it runs along another side. */
const THICKEST_M = 1;

export const raised = (at: GroundPoint, up: number): ModelPoint => ({ ...at, up });
export const outBy = (at: GroundPoint, out: GroundPoint, byM: number): GroundPoint =>
  plus(at, times(out, byM));
