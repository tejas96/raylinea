import type { SteelPartsDrawn } from '@raylinea/data/react';
import type { GroundBox, RoofScene } from '@raylinea/domain';
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  DataTexture,
  Float32BufferAttribute,
  FloatType,
  type Material,
  RGBAFormat,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import type { RoofGeometries } from './roof-dressed-mesh';

/**
 * The Structure step sees the steel behind a parapet, with one shader line on the
 * walls' own material and no mesh of its own. The house stands solid and real, as in every other
 * step; only a parapet's upright side that stands between the camera and the
 * steel on its own roof — a low frame behind it — lets the steel through. Its top, which looks up,
 * stays whole, so the wall's line still reads. There one pixel in four of the wall still shows, an even
 * screen: the walls stay opaque, so whatever stands behind them, glass or zinc, is hidden or shown by
 * the depth alone, and nothing is sorted.
 */

/** A face this near to upright is a wall's side; its top, which looks up, stays whole. */
const UPRIGHT = 0.5;
/** A frame stands on the roof whose top lies at most this far under its feet, m. */
const FEET_ROOM_M = 0.5;
/** A direction this short on one axis is taken as this much, so the box test never divides by none. */
const NONE = 1e-6;
const XYZ = 3;
/** Numbers to a texel; texels to a box (its low corner, then its high one, each with half its way). */
const RGBA = 4;
const BOX_TEXELS = 2;
/** The most texels a row of the boxes' texture holds: an even count, so a box never breaks a row. */
const ROW_TEXELS = 2048;
/** Each corner's roof's boxes: the first and how many; none on a corner that is no parapet's. */
const RANGE = 'hgSteelBoxes';
const RANGE_SIZE = 2;

/** A point or a size in the scene's own axes: east, up and south, m. */
type Xyz = [number, number, number];
const AXES = [0, 1, 2] as const;

/**
 * A box round one table of steel, turned with it: `along` is the way its bar that is longest seen from
 * above runs (`wayOf`; its east and south, one long). A box laid east to west round a turned row is mostly air, and the wall would
 * open where no steel is.
 */
interface SteelBox {
  readonly along: readonly [number, number];
  /** Its corners in its own axes: along, up, and across to the right hand of `along`. */
  readonly low: Readonly<Xyz>;
  readonly high: Readonly<Xyz>;
}

/** The boxes round the tables of steel on each roof, by the roof's place in the design. */
export type SteelBoxes = ReadonlyMap<number, readonly SteelBox[]>;

/** The way a table runs on the plan: that of its bar longest seen from above; east with none. */
function wayOf(
  { from, to }: SteelPartsDrawn['bars'],
  [first, last]: readonly [number, number],
): readonly [number, number] {
  let way: readonly [number, number] = [1, 0];
  let longest = 0;
  for (let i = first; i < last; i++) {
    const east = (to[XYZ * i] ?? 0) - (from[XYZ * i] ?? 0);
    const south = (from[XYZ * i + 1] ?? 0) - (to[XYZ * i + 1] ?? 0);
    const long = Math.hypot(east, south);
    if (long <= longest) continue;
    longest = long;
    way = [east / long, south / long];
  }
  return way;
}

/** The box round one table's bars; `null` with none. */
function barsBoxOf(
  bars: SteelPartsDrawn['bars'],
  range: readonly [number, number],
): SteelBox | null {
  const [first, last] = range;
  if (last <= first) return null;
  const along = wayOf(bars, range);
  const low: Xyz = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
  const high: Xyz = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
  const at: Xyz = [0, 0, 0];
  for (let i = first; i < last; i++) {
    for (const list of [bars.from, bars.to]) {
      // A bar's ends are east, north and up; the scene's axes are east, up and south.
      const [east, south] = [list[XYZ * i] ?? 0, -(list[XYZ * i + 1] ?? 0)];
      at[0] = east * along[0] + south * along[1];
      at[1] = list[XYZ * i + 2] ?? 0;
      at[2] = south * along[0] - east * along[1];
      for (const axis of AXES) {
        low[axis] = Math.min(low[axis], at[axis]);
        high[axis] = Math.max(high[axis], at[axis]);
      }
    }
  }
  return { along, low, high };
}

/** Each roof's own ground on the plan: the box round its outline. */
type RoofGround = GroundBox & { readonly roof: number };

function roofGroundsOf(scene: RoofScene): RoofGround[] {
  return scene.prisms
    .filter((prism) => prism.part === 'body')
    .map(({ roof, outer }) => {
      const easts = outer.map((corner) => corner.east);
      const norths = outer.map((corner) => corner.north);
      return {
        roof,
        ...{ west: Math.min(...easts), east: Math.max(...easts) },
        ...{ south: Math.min(...norths), north: Math.max(...norths) },
      };
    });
}

/** The roof a table stands on: of the roofs under its middle, the highest whose top is at its feet. */
function roofUnder(box: SteelBox, grounds: readonly RoofGround[], scene: RoofScene): number | null {
  const [along, across] = [(box.low[0] + box.high[0]) / 2, (box.low[2] + box.high[2]) / 2];
  const east = along * box.along[0] - across * box.along[1];
  const north = -(along * box.along[1] + across * box.along[0]);
  const under = grounds.filter(
    (ground) =>
      east >= ground.west && east <= ground.east && north >= ground.south && north <= ground.north,
  );
  const topOf = (roof: number) => scene.levels[roof]?.topM ?? 0;
  const standing = under.filter((ground) => topOf(ground.roof) <= box.low[1] + FEET_ROOM_M);
  const roofs = (standing.length > 0 ? standing : under).map((ground) => ground.roof);
  if (roofs.length === 0) return null;
  return roofs.reduce((best, roof) => (topOf(roof) > topOf(best) ? roof : best));
}

/** How far a bar may climb over its length on the plan and still count as level: a purlin, not a brace. */
const LEVEL_CLIMB = 0.1;

/** The lowest level bar of a table, where its frame begins over its legs; the box's own foot with none. */
function frameLowM(
  { from, to }: SteelPartsDrawn['bars'],
  [first, last]: readonly [number, number],
  box: SteelBox,
): number {
  let lowest = Number.POSITIVE_INFINITY;
  for (let i = first; i < last; i++) {
    const [foot, head] = [from[XYZ * i + 2] ?? 0, to[XYZ * i + 2] ?? 0];
    const long = Math.hypot(
      (to[XYZ * i] ?? 0) - (from[XYZ * i] ?? 0),
      (to[XYZ * i + 1] ?? 0) - (from[XYZ * i + 1] ?? 0),
    );
    if (Math.abs(head - foot) > LEVEL_CLIMB * long || long === 0) continue;
    lowest = Math.min(lowest, foot, head);
  }
  return Number.isFinite(lowest) ? lowest : box.low[1];
}

/** How high each roof's parapets reach; none on a roof with no parapet. */
function wallTopsOf(scene: RoofScene): ReadonlyMap<number, number> {
  const tops = new Map<number, number>();
  for (const { part, roof, topM, rise } of scene.prisms) {
    if (part !== 'parapet') continue;
    tops.set(roof, Math.max(tops.get(roof) ?? topM, topM + Math.max(0, ...(rise ?? []))));
  }
  return tops;
}

/**
 * The box round each low table of steel on each roof: its bars, on the roof it stands on, down to that
 * roof's top, so the blocks under the legs count too. A frame that begins over its roof's wall is seen
 * over it: it opens no wall.
 */
export function steelBoxesOf(made: SteelPartsDrawn, scene: RoofScene): SteelBoxes {
  const grounds = roofGroundsOf(scene);
  const walls = wallTopsOf(scene);
  const boxes = new Map<number, SteelBox[]>();
  for (const { bars } of made.rows) {
    const box = barsBoxOf(made.bars, bars);
    const roof = box === null ? null : roofUnder(box, grounds, scene);
    const wallM = roof === null ? undefined : walls.get(roof);
    if (box === null || roof === null || wallM === undefined) continue;
    if (frameLowM(made.bars, bars, box) >= wallM) continue;
    const floorM = Math.min(box.low[1], scene.levels[roof]?.topM ?? box.low[1]);
    const floored: SteelBox = { ...box, low: [box.low[0], floorM, box.low[2]] };
    boxes.set(roof, [...(boxes.get(roof) ?? []), floored]);
  }
  return boxes;
}

/**
 * The boxes as the walls' shader reads them: two texels a box, in rows of `row` texels, each roof's
 * boxes together; and where each roof's begin and how many it has.
 */
export interface SteelSeen {
  readonly texture: DataTexture;
  readonly row: number;
  readonly ranges: ReadonlyMap<number, readonly [number, number]>;
}

function steelSeenOf(boxes: SteelBoxes): SteelSeen {
  const count = [...boxes.values()].reduce((sum, each) => sum + each.length, 0);
  const row = Math.min(ROW_TEXELS, Math.max(BOX_TEXELS, count * BOX_TEXELS));
  const rows = Math.max(1, Math.ceil((count * BOX_TEXELS) / row));
  const texels = new Float32Array(row * rows * RGBA);
  const ranges = new Map<number, readonly [number, number]>();
  let next = 0;
  for (const [roof, each] of boxes) {
    ranges.set(roof, [next, each.length]);
    for (const { low, high, along } of each) {
      // Each corner's texel keeps one half of the way in its fourth number.
      texels.set([...low, along[0]], next * BOX_TEXELS * RGBA);
      texels.set([...high, along[1]], (next * BOX_TEXELS + 1) * RGBA);
      next += 1;
    }
  }
  const texture = new DataTexture(texels, row, rows, RGBAFormat, FloatType);
  texture.needsUpdate = true;
  return { texture, row, ranges };
}

/** Each parapet's corners name the boxes of the steel on their roof; every other corner none. */
function parapetsBeforeSteel(model: RoofGeometries, seen: SteelSeen): void {
  const count = model.walls.getAttribute('position').count;
  const range = new Float32Array(count * RANGE_SIZE);
  for (const { roof, from, to } of model.parapets) {
    const boxes = seen.ranges.get(roof);
    if (boxes === undefined) continue;
    for (let corner = from; corner < to; corner++) range.set(boxes, corner * RANGE_SIZE);
  }
  model.walls.setAttribute(RANGE, new Float32BufferAttribute(range, RANGE_SIZE));
}

/** The steel the walls' parapets let through, laid on the walls; `null` with none to see. */
export function useSteelSeen(model: RoofGeometries, steel: SteelBoxes | null): SteelSeen | null {
  const invalidate = useThree((three) => three.invalidate);
  const seen = useMemo(() => (steel === null ? null : steelSeenOf(steel)), [steel]);
  useEffect(() => () => seen?.texture.dispose(), [seen]);
  // Each parapet's corners name their roof's steel; a new model or new steel names it again.
  useEffect(() => {
    if (seen === null) return;
    parapetsBeforeSteel(model, seen);
    invalidate();
  }, [model, seen, invalidate]);
  return seen;
}

const VERTEX = `attribute vec2 ${RANGE};
flat varying ivec2 hgRange;
varying vec3 hgAt;
varying vec3 hgEye;
varying float hgFlat;
`;
const FRAGMENT = `uniform highp sampler2D hgBoxes;
uniform int hgBoxRow;
flat varying ivec2 hgRange;
varying vec3 hgAt;
varying vec3 hgEye;
varying float hgFlat;
vec4 hgTexel( int at ) {
	return texelFetch( hgBoxes, ivec2( at % hgBoxRow, at / hgBoxRow ), 0 );
}
/** A point or a way in a box's own axes: along its table, up, and across. */
vec3 hgTurned( vec3 v, vec2 along ) {
	return vec3( v.x * along.x + v.z * along.y, v.y, v.z * along.x - v.x * along.y );
}
`;
/** Where the camera stands, in the walls' own axes: the steel's boxes are in them too. */
const CORNER = `#include <begin_vertex>
	hgRange = ivec2( ${RANGE} + 0.5 );
	hgAt = position;
	hgEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz;
	hgFlat = abs( normal.y );`;
/**
 * The line from the camera through this point of a parapet's side, past it, meets a table of steel on
 * its roof: three pixels in four are left out, in an even screen of whole pixels.
 */
const SCREEN = `#include <clipping_planes_fragment>
	if ( hgRange.y > 0 && hgFlat < ${UPRIGHT} ) {
		bool hgHides = false;
		for ( int i = 0; i < hgRange.y && !hgHides; i++ ) {
			int hgBox = ${BOX_TEXELS} * ( hgRange.x + i );
			vec4 hgLow = hgTexel( hgBox );
			vec4 hgHigh = hgTexel( hgBox + 1 );
			vec2 hgAlong = vec2( hgLow.w, hgHigh.w );
			vec3 hgHere = hgTurned( hgAt, hgAlong );
			vec3 hgWay = hgTurned( hgAt - hgEye, hgAlong );
			vec3 hgSafe = mix( vec3( ${NONE} ), hgWay, step( vec3( ${NONE} ), abs( hgWay ) ) );
			vec3 hgFrom = ( hgLow.xyz - hgHere ) / hgSafe;
			vec3 hgTo = ( hgHigh.xyz - hgHere ) / hgSafe;
			vec3 hgIn3 = min( hgFrom, hgTo );
			vec3 hgOut3 = max( hgFrom, hgTo );
			// Past this point: a parapet the steel reaches into is not before it.
			float hgIn = max( max( hgIn3.x, hgIn3.y ), hgIn3.z );
			hgHides = hgIn > 0.0 && min( min( hgOut3.x, hgOut3.y ), hgOut3.z ) > hgIn;
		}
		vec2 hgPixel = mod( floor( gl_FragCoord.xy ), 2.0 );
		if ( hgHides && hgPixel.x + hgPixel.y > 0.0 ) discard;
	}`;

/** The shader's own uniforms, kept on the material so new steel needs no new shader. */
interface SeenUniforms {
  readonly hgBoxes: { value: DataTexture | null };
  readonly hgBoxRow: { value: number };
}

function uniformsOf(material: Material): SeenUniforms {
  const kept = material.userData.hgSeen as SeenUniforms | undefined;
  if (kept !== undefined) return kept;
  const made: SeenUniforms = { hgBoxes: { value: null }, hgBoxRow: { value: 1 } };
  material.userData.hgSeen = made;
  return made;
}

/**
 * The walls' see-through in the Structure step, with the steel to see; `null`: the walls are drawn as they
 * are in every other step. Both of the walls' shaders are given the steel's uniforms: three.js keeps one
 * set of them a material, the last shader's it made, and takes a shader it made before with that set.
 */
export function wallsSeeThrough(material: Material | null, seen: SteelSeen | null): void {
  if (material === null) return;
  const on = seen !== null;
  if (on) {
    const uniforms = uniformsOf(material);
    uniforms.hgBoxes.value = seen.texture;
    uniforms.hgBoxRow.value = seen.row;
  }
  if ((material.userData.hgSteel ?? false) === on) return;
  material.userData.hgSteel = on;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniformsOf(material));
    if (!on) return;
    shader.vertexShader = VERTEX.concat(
      shader.vertexShader.replace('#include <begin_vertex>', CORNER),
    );
    shader.fragmentShader = FRAGMENT.concat(
      shader.fragmentShader.replace('#include <clipping_planes_fragment>', SCREEN),
    );
  };
  material.customProgramCacheKey = () => (on ? 'parapets-see-through' : 'walls');
  material.needsUpdate = true;
}
