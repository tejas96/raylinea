import type { GroundPoint } from './ground';
import type { ModelPoint } from './roof-scene';
import { heightAt, percentile } from './site-grid';
import { type Eye, layerAt, type SkylineGround } from './site-skyline';

/**
 * What a street photo sees: the map provider holds photos on every street
 * round a house, and the nearest on a side is often one that looks at a neighbour's wall. A photo
 * is the house's only when its lens has a clear line to the roof's edge over the height map.
 */

/** A photo's own street, the kerb and a parked car: nothing this near the lens hides the house. */
const NEAR_LENS_M = 3;
/** The line of sight is read every this far. */
const STEP_M = 0.5;
/** A cell this far over the line of sight hides what stands behind it: a leaf does not. */
const OVER_M = 0.5;
/** The roof's edge is read at a point every this far. */
const EDGE_STEP_M = 1;
/**
 * The march stops this far short of the roof's edge: the height map's cells at a wall read the wall,
 * a parapet or a tank, and the scan lays a house a little wider than it is drawn — the house is
 * never in its own way.
 */
const SHORT_OF_EDGE_M = 1.5;
/** A photo sees the house when this many metres of its roofs' edge are in its sight: a narrow end is enough. */
const SEEN_EDGE_M = 2;
/** The street under a photo: the low cells within this far of it. */
const STREET_REACH_M = 2;
const STREET_LOW_SHARE = 0.1;

/** Points along a roof's top edge, at its height: what a photo is asked to see. */
export function roofEdgePoints(
  outline: readonly GroundPoint[],
  topM: number,
): readonly ModelPoint[] {
  const points: ModelPoint[] = [];
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length] as GroundPoint;
    const long = Math.hypot(to.east - from.east, to.north - from.north);
    const parts = Math.max(1, Math.round(long / EDGE_STEP_M));
    for (let part = 0; part < parts; part += 1) {
      const t = part / parts;
      points.push({
        east: from.east + (to.east - from.east) * t,
        north: from.north + (to.north - from.north) * t,
        up: topM,
      });
    }
  });
  return points;
}

/** Whether the lens has a clear line to a point of the roof's edge, over what stands between. */
function clearTo(ground: SkylineGround, eye: Eye, target: ModelPoint): boolean {
  const far = Math.hypot(target.east - eye.east, target.north - eye.north);
  const way = { east: (target.east - eye.east) / far, north: (target.north - eye.north) / far };
  const rise = (target.up - eye.height) / far;
  for (let d = NEAR_LENS_M; d < far - SHORT_OF_EDGE_M; d += STEP_M) {
    const spot = { east: eye.east + way.east * d, north: eye.north + way.north * d };
    const layer = layerAt(ground, spot);
    if (layer === null) continue;
    // A cell with no data reads NaN, which hides nothing.
    if (heightAt(layer, spot) > eye.height + rise * d + OVER_M) return false;
  }
  return true;
}

/**
 * Whether a photo taken at `eye` sees the house: two metres of its roofs' edge or more in a clear
 * line of sight. The far edges, behind the house itself, are never seen from the street, so the
 * share of the whole edge says nothing. With no height map nothing can be told, and every photo is
 * taken to see it.
 */
export function roadSees(
  ground: SkylineGround | null,
  eye: Eye,
  edge: readonly ModelPoint[],
): boolean {
  if (ground === null || ground.layers.length === 0 || edge.length === 0) return true;
  let seenM = 0;
  for (const point of edge) {
    if (clearTo(ground, eye, point)) seenM += EDGE_STEP_M;
    if (seenM >= SEEN_EDGE_M) return true;
  }
  return false;
}

/**
 * The street's height under a photo, above the site's ground: the low cells round it, so a car or a
 * tree's crown over the road is not the road. `0` where the height map holds nothing there.
 */
export function streetLevelAt(ground: SkylineGround | null, at: GroundPoint): number {
  if (ground === null) return 0;
  const heights: number[] = [];
  for (let north = -STREET_REACH_M; north <= STREET_REACH_M; north += STEP_M) {
    for (let east = -STREET_REACH_M; east <= STREET_REACH_M; east += STEP_M) {
      const spot = { east: at.east + east, north: at.north + north };
      const layer = layerAt(ground, spot);
      if (layer === null) continue;
      const height = heightAt(layer, spot);
      if (Number.isFinite(height)) heights.push(height);
    }
  }
  return heights.length === 0 ? 0 : percentile(heights, STREET_LOW_SHARE);
}
