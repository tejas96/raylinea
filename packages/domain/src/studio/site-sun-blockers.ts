import type { GroundBox, GroundPoint } from './ground';
import type { ModelPoint, RoofScene, SceneFace, ScenePrism } from './roof-scene';
import { pointInside } from './roof-shape';
import type { HeightGrid, SiteLineUp } from './site-data';
import { gridCoarsened, ringBox } from './site-grid';
import { CUT_CELL_M, mapCutsOf, placedCellsOf, type RoofCut, roofCutsOf } from './site-map-cut';
import { opacityOf, seeThroughOf } from './site-see-through';
import { type SkyLight, skyLightOf } from './site-sky-light';
import { type Eye, layerAt, type Skyline, type SkylineGround } from './site-skyline';

/**
 * The one shade model (roof step S1): what stands between a roof and the sun, read
 * the same by the 3D shadows, the Sunlight share and the sun chart. The height map moved where the
 * person lined it up, cut out under the roofs they drew; their roofs laid in at their own height
 * and slope; the far hills. Every eye stands a panel's height over the roof as drawn, and every
 * read looks the same distance out.
 */

/** A panel lies a little over the deck: every eye stands this high over the roof as drawn. */
export const SUN_EYE_M = 0.3;
/** The drawn roofs as the 3D model stands them: their solids and their sloped faces. */
export type DrawnRoofs = Pick<RoofScene, 'prisms' | 'faces'>;

/** What stands between a roof and the sun: one model the chart, Sunlight and the shadows read. */
export interface SunBlockers extends SkylineGround {
  /** The drawn roofs: each eye stands over its own roof as drawn. */
  readonly drawn: DrawnRoofs;
  /** The far hills, from PVGIS; `null` where it had none. */
  readonly far: Skyline | null;
  readonly sky: SkyLight;
}

/** Thin parts the sun passes through or round: a railing, an open shed's posts. */
const SEE_THROUGH: ReadonlySet<ScenePrism['part']> = new Set(['rail', 'post']);
/** The parts of a roof a panel lies on: its top, an open shed's sheet, a hole's floor. */
const DECKS: ReadonlySet<ScenePrism['part']> = new Set(['body', 'sheet', 'floor']);

const ground = (point: ModelPoint): GroundPoint => ({ east: point.east, north: point.north });

/** How high a solid's top stands at a point of its plan; `NaN` off it. */
function prismTopAt(prism: ScenePrism, at: GroundPoint): number {
  if (!pointInside(at, prism.outer)) return Number.NaN;
  if (prism.holes.some((hole) => pointInside(at, hole))) return Number.NaN;
  return prism.rise === undefined ? prism.topM : prism.topM + riseAt(prism.outer, prism.rise, at);
}

/** Corners this close to one line hold no plane: the mean rise stands for them all. */
const FLAT_SPREAD = 1e-9;

/**
 * A parapet's rise on a slope at a point: its corners' rises lie on the face's plane, so the plane
 * through them (by least squares, exact for corners on one plane) gives it anywhere along the strip.
 */
function riseAt(outer: readonly GroundPoint[], rise: readonly number[], at: GroundPoint): number {
  const n = outer.length;
  const east = outer.reduce((sum, p) => sum + p.east, 0) / n;
  const north = outer.reduce((sum, p) => sum + p.north, 0) / n;
  const mean = rise.reduce((sum, r) => sum + r, 0) / n;
  let ee = 0;
  let en = 0;
  let nn = 0;
  let er = 0;
  let nr = 0;
  outer.forEach((p, i) => {
    const e = p.east - east;
    const o = p.north - north;
    const r = (rise[i] ?? mean) - mean;
    ee += e * e;
    en += e * o;
    nn += o * o;
    er += e * r;
    nr += o * r;
  });
  const det = ee * nn - en * en;
  if (Math.abs(det) < FLAT_SPREAD) return mean;
  const perEast = (er * nn - nr * en) / det;
  const perNorth = (nr * ee - er * en) / det;
  return mean + perEast * (at.east - east) + perNorth * (at.north - north);
}

/** How high a sloped face stands at a point of its plan, on its own plane; `NaN` off it. */
function faceTopAt(face: SceneFace, at: GroundPoint): number {
  const plan = face.corners.map(ground);
  if (!pointInside(at, plan)) return Number.NaN;
  if (face.holes.some((hole) => pointInside(at, hole.map(ground)))) return Number.NaN;
  // The face's normal by Newell's sum, so any corner order and any number of corners hold.
  let nx = 0;
  let ny = 0;
  let nz = 0;
  face.corners.forEach((p, i) => {
    const q = face.corners[(i + 1) % face.corners.length] as ModelPoint;
    nx += (p.north - q.north) * (p.up + q.up);
    ny += (p.up - q.up) * (p.east + q.east);
    nz += (p.east - q.east) * (p.north + q.north);
  });
  const first = face.corners[0];
  if (first === undefined || Math.abs(nz) < 1e-9) return Number.NaN;
  return first.up - (nx * (at.east - first.east) + ny * (at.north - first.north)) / nz;
}

/** The highest part of the drawn roofs at a point, those `keep` keeps; `NaN` where none is. */
function drawnTopAt(
  drawn: DrawnRoofs,
  at: GroundPoint,
  keep: (part: { readonly roof: number; readonly part?: ScenePrism['part'] }) => boolean,
): number {
  let top = Number.NaN;
  const higher = (h: number) => {
    if (!Number.isNaN(h) && !(h <= top)) top = h;
  };
  for (const prism of drawn.prisms) if (keep(prism)) higher(prismTopAt(prism, at));
  for (const face of drawn.faces) if (keep(face)) higher(faceTopAt(face, at));
  return top;
}

/** How high the drawn parts stand at a spot, whatever they are; `NaN` where none does. */
export const drawnTopOver = (drawn: DrawnRoofs, at: GroundPoint): number =>
  drawnTopAt(drawn, at, () => true);

/** The plan boxes of the drawn parts that cast, each with its own top; see-through things apart. */
function drawnCastersOf(drawn: DrawnRoofs) {
  const prisms = drawn.prisms
    .filter((prism) => !SEE_THROUGH.has(prism.part) && opacityOf(prism) >= 1)
    .map((prism) => ({
      box: ringBox(prism.outer, 0),
      topAt: (at: GroundPoint) => prismTopAt(prism, at),
    }));
  const faces = drawn.faces.map((face) => ({
    box: ringBox(face.corners.map(ground), 0),
    topAt: (at: GroundPoint) => faceTopAt(face, at),
  }));
  return [...prisms, ...faces];
}

/** Each cell of a layer whose middle lies in `box`: its index and its middle. */
function eachCellIn(
  layer: Pick<HeightGrid, 'west' | 'south' | 'stepM' | 'cols' | 'rows'>,
  box: GroundBox,
  visit: (i: number, at: GroundPoint) => void,
): void {
  const { west, south, stepM, cols, rows } = layer;
  const fromCol = Math.max(0, Math.floor((box.west - west) / stepM));
  const toCol = Math.min(cols - 1, Math.floor((box.east - west) / stepM));
  const fromRow = Math.max(0, Math.floor((box.south - south) / stepM));
  const toRow = Math.min(rows - 1, Math.floor((box.north - south) / stepM));
  for (let r = fromRow; r <= toRow; r += 1) {
    for (let c = fromCol; c <= toCol; c += 1) {
      visit(r * cols + c, { east: west + (c + 0.5) * stepM, north: south + (r + 0.5) * stepM });
    }
  }
}

/**
 * One grid of the model: the map moved and lifted where the person lined it up, its cells under
 * and against the drawn roofs cut out, and the drawn roofs laid in at their own tops.
 */
function layerOf(
  grid: HeightGrid,
  lineUp: SiteLineUp,
  cuts: readonly RoofCut[],
  casters: ReturnType<typeof drawnCastersOf>,
): HeightGrid {
  const { cols, rows, stepM } = grid;
  const west = grid.west + lineUp.east;
  const south = grid.south + lineUp.north;
  const heights = new Float32Array(cols * rows);
  for (let i = 0; i < heights.length; i += 1) {
    heights[i] = (grid.heights[i] ?? Number.NaN) + lineUp.lift;
  }
  const frame = { west, south, stepM, cols, rows };
  // Each drawn roof cuts only inside its own box: the rest of the map is copied as it is.
  for (const { box, cut } of mapCutsOf(cuts, placedCellsOf(grid, lineUp, CUT_CELL_M))) {
    eachCellIn(frame, box, (i, at) => {
      if (cut(at, heights[i] as number)) heights[i] = Number.NaN;
    });
  }
  // A drawn part stands for the map it replaces: the highest of the parts there, never the map.
  const laid = new Uint8Array(cols * rows);
  for (const caster of casters) {
    eachCellIn(frame, caster.box, (i, at) => {
      const top = caster.topAt(at);
      if (Number.isNaN(top)) return;
      heights[i] = laid[i] === 1 ? Math.max(heights[i] as number, top) : top;
      laid[i] = 1;
    });
  }
  return { west, south, stepM, cols, rows, heights };
}

/**
 * The model reads the map a cell this size a side at the finest, each cell the highest of those it
 * holds, so a thin wall stays: shade needs no finer, and Google's sharpest map would cost the
 * model's build and every eye's march many times over.
 */
const SHADE_CELL_M = 0.25;

/** A grid read at the model's cell at the finest. */
function shadeGridOf(grid: HeightGrid): HeightGrid {
  const factor = Math.max(1, Math.round(SHADE_CELL_M / grid.stepM));
  return factor === 1 ? grid : gridCoarsened(grid, factor);
}

/** Each area's sharp grid, then its metre one: the sharpest first, each read at the model's cell. */
function shadeGridsOf(
  areas: readonly { readonly grid: HeightGrid; readonly surround: HeightGrid }[],
): HeightGrid[] {
  return [...areas.map((area) => area.grid), ...areas.map((a) => a.surround)].map(shadeGridOf);
}

/**
 * The site's shade model: each area's sharp grid, then its metre one, made into the model's
 * layers; the drawn roofs; the far hills; the place's sky light.
 */
export function sunBlockersOf(input: {
  readonly areas: readonly { readonly grid: HeightGrid; readonly surround: HeightGrid }[];
  readonly lineUp: SiteLineUp;
  readonly cuts: readonly RoofCut[];
  readonly drawn: DrawnRoofs;
  readonly far: Skyline | null;
  readonly sky: SkyLight;
}): SunBlockers {
  const casters = drawnCastersOf(input.drawn);
  const layers = shadeGridsOf(input.areas).map((grid) =>
    layerOf(grid, input.lineUp, input.cuts, casters),
  );
  let topM = Number.NEGATIVE_INFINITY;
  for (const layer of layers) {
    for (const h of layer.heights) if (h > topM) topM = h;
  }
  // A thing that lets some sun through — a tree's crown — stands on layers of its own.
  const see = seeThroughOf(input.drawn.prisms, layers, prismTopAt);
  return { layers, topM, drawn: input.drawn, far: input.far, sky: input.sky, see };
}

/**
 * An eye over roof `roof` as drawn, at a spot of its plan: on its deck — its top, its sloped face,
 * an open shed's sheet, a hole's floor — never on a parapet. `null` off the roof, or where no
 * layer of the map reaches the spot.
 */
export function roofEyeAt(blockers: SunBlockers, roof: number, at: GroundPoint): Eye | null {
  if (layerAt(blockers, at) === null) return null;
  const deck = deckTopAt(blockers.drawn, roof, at);
  return Number.isNaN(deck) ? null : { ...at, height: deck + SUN_EYE_M };
}

/**
 * How high roof `roof`'s deck stands at a spot of its plan — its top, its sloped face, an open
 * shed's sheet, a hole's floor, never a parapet; `NaN` off the roof.
 */
function deckTopAt(drawn: DrawnRoofs, roof: number, at: GroundPoint): number {
  return drawnTopAt(
    drawn,
    at,
    (part) => part.roof === roof && (part.part === undefined || DECKS.has(part.part)),
  );
}

/** A grid of spots this far apart, to find a roof's spot nearest its middle. */
const SPOT_STEP_M = 0.5;

/**
 * The chart's eye over roof `roof`: at its middle, else — a ring, an L — the spot of the roof
 * nearest its middle; `null` where the roof has no deck the map reaches.
 */
export function chartEyeOf(
  blockers: SunBlockers,
  roof: number,
  corners: readonly GroundPoint[],
  middle: GroundPoint,
): Eye | null {
  const atMiddle = roofEyeAt(blockers, roof, middle);
  if (atMiddle !== null) return atMiddle;
  const box = ringBox(corners, 0);
  let best: Eye | null = null;
  let bestAway = Number.POSITIVE_INFINITY;
  for (let east = box.west + SPOT_STEP_M / 2; east < box.east; east += SPOT_STEP_M) {
    for (let north = box.south + SPOT_STEP_M / 2; north < box.north; north += SPOT_STEP_M) {
      const away = Math.hypot(east - middle.east, north - middle.north);
      if (away >= bestAway) continue;
      const eye = roofEyeAt(blockers, roof, { east, north });
      if (eye !== null) {
        best = eye;
        bestAway = away;
      }
    }
  }
  return best;
}

/**
 * The site's shade model from what the studio holds: the site data's grids, each drawn roof at its
 * place where the map is lined up (the Straight-down picture) in the design's order, the model of
 * those roofs, the line-up, the far hills and PVGIS's sky share (absent → assumed).
 */
export function siteBlockersOf(
  areas: readonly { readonly grid: HeightGrid; readonly surround: HeightGrid }[],
  input: {
    readonly roofs: readonly { readonly corners: readonly GroundPoint[] }[];
    readonly scene: Pick<RoofScene, 'prisms' | 'faces' | 'levels'>;
    readonly lineUp: SiteLineUp;
    readonly far: Skyline | null;
    readonly skyShare: number | undefined;
    /** Where the things cut the scan's shade (`objectShadeOf`). */
    readonly cuts?: readonly RoofCut[];
  },
): SunBlockers {
  return sunBlockersOf({
    areas,
    lineUp: input.lineUp,
    cuts: [...roofCutsOf(input.roofs, input.scene.levels), ...(input.cuts ?? [])],
    drawn: input.scene,
    far: input.far,
    sky: skyLightOf(input.skyShare),
  });
}
