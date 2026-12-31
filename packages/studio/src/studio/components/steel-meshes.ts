import type { FloatList, SpotFamilies, SpotFamily, SteelPartsDrawn } from '@raylinea/data/react';
import { MM_PER_M } from '@raylinea/domain';
import { CLEAT_M, sectionOutlineOf } from '@raylinea/domain/studio-kernel';
import {
  Box3,
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Path,
  Shape,
  Vector2,
  Vector3,
} from 'three';

/**
 * The steel's shapes and where each one stands: one unit bar for each section, its
 * true outline 1 m long, stretched to each bar's length by its own matrix; a plain box for the bars too
 * small to show their shape; one small shape for each kind of small part. A world point is east, north
 * and up from the pin; the scene's is east, up and south.
 */

/** A bolt's own size, and a clamp's, and any other small part's, in metres. */
const BOLT = { across: 0.012, long: 0.05 };
const CLAMP = { across: 0.04, high: 0.03, long: 0.04 };
const SMALL = 0.05;
/** A unit shape moved half its length so it starts at its own end or stands on its base. */
const HALF = 0.5;
/** Sides round a bolt. */
const BOLT_SIDES = 8;
/** Numbers to a point in a list; corners to a triangle. */
const XYZ = 3;
const CORNERS = 3;
/** Two ways this near together have no square between them. */
const PARALLEL = 1e-10;

/** A section's unit bar: its true outline in metres, 1 m long along +z. */
export function sectionBarOf(size: SteelPartsDrawn['sizes'][number]): BufferGeometry {
  const { outer, holes } = sectionOutlineOf(size);
  const shape = new Shape(outer.map(([x, y]) => new Vector2(x / MM_PER_M, y / MM_PER_M)));
  for (const hole of holes)
    shape.holes.push(new Path(hole.map(([x, y]) => new Vector2(x / MM_PER_M, y / MM_PER_M))));
  return new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 1, steps: 1 });
}

/** A plain bar: a unit box, 1 m long along +z. */
export const plainBarOf = (): BufferGeometry => new BoxGeometry(1, 1, 1).translate(0, 0, HALF);

/**
 * The small parts' shapes: a block or a foot's plate stands on its base, a flat plate lies about its
 * middle, a bolt along its own axis. A cleat cut from an angle is drawn by its section's own bar
 * (`cleatMatrixOf`); its shape here is the small piece any other cleat is.
 */
export function spotShapesOf(): Readonly<Record<SpotFamily, BufferGeometry>> {
  const based = () => new BoxGeometry(1, 1, 1).translate(0, HALF, 0);
  return {
    block: based(),
    plate: based(),
    flat: new BoxGeometry(1, 1, 1),
    angle: new BoxGeometry(1, 1, 1),
    clamp: based(),
    bolt: new CylinderGeometry(HALF, HALF, 1, BOLT_SIDES),
    small: new BoxGeometry(1, 1, 1),
  };
}

/** How a small part is drawn; `null` for one that only marks a place. A kind not known here is a small piece. */
export function familyAt(
  parts: SteelPartsDrawn,
  families: SpotFamilies,
  i: number,
): SpotFamily | null {
  const family = families[parts.spots.kind[i] as number];
  return family === undefined ? 'small' : family;
}

/** A cleat cut from an angle: its section's place in `sizes`; `null` for any other small part. */
export function angleCleatOf(
  parts: SteelPartsDrawn,
  families: SpotFamilies,
  i: number,
): number | null {
  if (families[parts.spots.kind[i] as number] !== 'angle') return null;
  const size = parts.spots.key[i] as number;
  return parts.sizes[size]?.shape === 'angle' ? size : null;
}

/** The triangles one geometry draws. */
export const trianglesOf = (geometry: BufferGeometry): number =>
  (geometry.index?.count ?? geometry.getAttribute('position').count) / CORNERS;

const scene = (list: FloatList, i: number, out: Vector3): Vector3 =>
  out.set(list[XYZ * i] as number, list[XYZ * i + 2] as number, -(list[XYZ * i + 1] as number));

const from = new Vector3();
const to = new Vector3();
const up = new Vector3();
const side = new Vector3();
const way = new Vector3();

/** Unit `y` and `z` from two ways: `z` as given, `y` the up way made square to it; `x` across both. */
function basisOf(upWay: Vector3, along: Vector3): boolean {
  way.copy(along).normalize();
  up.copy(upWay).addScaledVector(way, -upWay.dot(way));
  if (up.lengthSq() < PARALLEL) up.set(0, 1, 0).addScaledVector(way, -way.y);
  if (up.lengthSq() < PARALLEL) up.set(1, 0, 0);
  up.normalize();
  side.crossVectors(up, way).normalize();
  return true;
}

/**
 * How far a plain box of at least `leastM` goes down, so it grows below its bar only: seen from far, the
 * thick steel of a big roof would else come through the panels that lie on it.
 */
export const boxDropOf = (heightM: number, leastM: number): number =>
  Math.max(leastM - heightM, 0) / 2;

/**
 * Bar `i`: its section across `x` (width) and `y` (height), its length along `z`. The outline's right, where
 * a section is open, lies toward `(to − from) × up`, as the maker says it, so `z` runs back from the
 * bar's far end: the three ways keep their turn and its faces stay out. `widthM` and `heightM` scale a
 * plain box to the section's size; a true section keeps its own (1). `dropM` lets one drawn thicker than
 * its bar down by so much.
 */
export function barMatrixOf(
  parts: SteelPartsDrawn,
  i: number,
  widthM = 1,
  heightM = 1,
  out = new Matrix4(),
  dropM = 0,
): Matrix4 {
  const { bars } = parts;
  scene(bars.from, i, from);
  scene(bars.to, i, to);
  const run = to.clone().sub(from);
  const long = run.length();
  basisOf(scene(bars.up, i, new Vector3()), run);
  to.addScaledVector(up, -dropM);
  return out
    .makeBasis(side.multiplyScalar(-widthM), up.multiplyScalar(heightM), way.multiplyScalar(-long))
    .setPosition(to);
}

/** A small part's sides across `x`, up `y` and along `z`, m, as its family draws it. */
function spotSidesOf(
  parts: SteelPartsDrawn,
  i: number,
  family: SpotFamily,
): readonly [number, number, number] {
  const key = parts.spots.key[i] as number;
  const foot = parts.feet[key];
  const long = parts.spots.long[i] as number;
  const m = (mm: number) => mm / MM_PER_M;
  if (family === 'block' && foot !== undefined)
    return [m(foot.sizeMm[1]), m(foot.sizeMm[2]), long > 0 ? long : m(foot.sizeMm[0])];
  if (family === 'plate' && foot !== undefined)
    return [m(foot.plateMm[1]), m(foot.plateMm[2]), m(foot.plateMm[0])];
  // A flat plate's width lies across, its thickness up its face's way, its length along.
  const plate = family === 'flat' ? parts.plates[key] : undefined;
  if (plate !== undefined) return [m(plate.mm[0]), m(plate.mm[2]), m(plate.mm[1])];
  if (family === 'bolt') return [BOLT.across, BOLT.long, BOLT.across];
  if (family === 'clamp') return [CLAMP.across, CLAMP.high, CLAMP.long];
  return [SMALL, SMALL, SMALL];
}

/** Small part `i`, as its family draws it: a block's and a plate's size from the frame's foot. */
export function spotMatrixOf(
  parts: SteelPartsDrawn,
  i: number,
  family: SpotFamily,
  out = new Matrix4(),
): Matrix4 {
  const { spots } = parts;
  scene(spots.at, i, from);
  basisOf(scene(spots.up, i, new Vector3()), scene(spots.along, i, new Vector3()));
  const [x, y, z] = spotSidesOf(parts, i, family);
  return out
    .makeBasis(side.multiplyScalar(x), up.multiplyScalar(y), way.multiplyScalar(z))
    .setPosition(from);
}

/**
 * Cleat `i`, a piece of its angle `CLEAT_M` long, drawn by its section's unit bar: its heel at its
 * place, its lying leg along `along` on the bar under it and its standing leg up `up` against the bar
 * it holds — as the maker places it and its holes are read — its length across both, about its place.
 * The outline's heel is its lower left, half its width and height from its middle (`steel-outline`).
 */
export function cleatMatrixOf(parts: SteelPartsDrawn, i: number, out = new Matrix4()): Matrix4 {
  const { spots } = parts;
  const size = parts.sizes[spots.key[i] as number];
  scene(spots.at, i, from);
  basisOf(scene(spots.up, i, new Vector3()), scene(spots.along, i, new Vector3()));
  const [b, h] = size === undefined ? [0, 0] : [size.b / MM_PER_M, size.h / MM_PER_M];
  from.addScaledVector(way, b * HALF).addScaledVector(up, h * HALF);
  from.addScaledVector(side, CLEAT_M * HALF);
  // Its length runs back across `side`, so the three ways keep their turn and its faces stay out.
  return out.makeBasis(way, up, side.multiplyScalar(-CLEAT_M)).setPosition(from);
}

/** Each table's middle in the scene, for its distance from the camera. */
export function rowMiddlesOf(parts: SteelPartsDrawn): Vector3[] {
  return parts.rows.map(({ bars }) => {
    const middle = new Vector3();
    const count = bars[1] - bars[0];
    for (let i = bars[0]; i < bars[1]; i++) middle.add(scene(parts.bars.from, i, from));
    return count > 0 ? middle.divideScalar(count) : middle;
  });
}

/** The room each table's bars take in the scene, for whether the view holds any of it. */
export function rowBoxesOf(parts: SteelPartsDrawn): Box3[] {
  return parts.rows.map(({ bars }) => {
    const box = new Box3();
    for (let i = bars[0]; i < bars[1]; i++)
      box
        .expandByPoint(scene(parts.bars.from, i, from))
        .expandByPoint(scene(parts.bars.to, i, from));
    return box;
  });
}
