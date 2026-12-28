import type { GroundPoint } from './ground';
import type { ScenePrism } from './roof-scene';
import { gridHolds, type HeightGrid, heightAt, ringBox } from './site-grid';

/**
 * What lets some sun through on the one shade model (review fix): a tree's crown, a
 * lattice mast, a fence — each a thing's shade shape with its opacity under 1. They stand apart from
 * the solid map, on layers of their own with the share of the sun each cell lets through, so a spot
 * behind a crown that stops three quarters of the sun keeps the other quarter.
 */

/** The solids that let some sun through, laid on the shade model's own grids. */
export interface SeeThroughGround {
  /** Each grid of the model, its cells the see-through solids' tops; `NaN` where none stands. */
  readonly layers: readonly HeightGrid[];
  /**
   * For each layer, the lowest any see-through solid starts in each cell: a crown stands off the
   * ground on its trunk, and the sun under it is not behind it.
   */
  readonly bottoms: readonly Float32Array[];
  /** For each layer, the share of the sun each cell lets through. */
  readonly passes: readonly Float32Array[];
  readonly topM: number;
}

/**
 * A band of sky a see-through solid stands in along one way from an eye: from the angle of its
 * bottom to that of its top, as slopes (rise over run), and the share of the sun it lets through.
 */
export interface SeeBand {
  readonly low: number;
  readonly high: number;
  readonly pass: number;
}

/** A solid stops all the sun, unless it says how much it stops. */
export const opacityOf = (prism: ScenePrism) => prism.opacity ?? 1;

/** The highest a solid stands at a point of its plan; `NaN` off it. */
type TopAt = (prism: ScenePrism, at: GroundPoint) => number;
type Frame = Pick<HeightGrid, 'west' | 'south' | 'stepM' | 'cols' | 'rows'>;

/**
 * One solid laid on one grid: in each cell under it, the higher top, the lower bottom, and the
 * least let through.
 */
function laidOn(
  frame: Frame,
  prism: ScenePrism,
  topAt: TopAt,
  into: { heights: Float32Array; bottoms: Float32Array; pass: Float32Array },
): number {
  const through = 1 - opacityOf(prism);
  const b = ringBox(prism.outer, 0);
  const fromCol = Math.max(0, Math.floor((b.west - frame.west) / frame.stepM));
  const toCol = Math.min(frame.cols - 1, Math.floor((b.east - frame.west) / frame.stepM));
  const fromRow = Math.max(0, Math.floor((b.south - frame.south) / frame.stepM));
  const toRow = Math.min(frame.rows - 1, Math.floor((b.north - frame.south) / frame.stepM));
  let highest = Number.NEGATIVE_INFINITY;
  for (let r = fromRow; r <= toRow; r += 1) {
    for (let c = fromCol; c <= toCol; c += 1) {
      const at = {
        east: frame.west + (c + 0.5) * frame.stepM,
        north: frame.south + (r + 0.5) * frame.stepM,
      };
      const top = topAt(prism, at);
      if (Number.isNaN(top)) continue;
      const i = r * frame.cols + c;
      if (!(top <= (into.heights[i] as number))) into.heights[i] = top;
      if (!(prism.footM >= (into.bottoms[i] as number))) into.bottoms[i] = prism.footM;
      into.pass[i] = Math.min(into.pass[i] as number, through);
      highest = Math.max(highest, top);
    }
  }
  return highest;
}

/**
 * The solids that let some sun through — those of `prisms` with an opacity under 1 — laid on each
 * of the model's grids: the highest there, and of those the one that lets least through; `null`
 * with none.
 */
export function seeThroughOf(
  prisms: readonly ScenePrism[],
  frames: readonly Frame[],
  topAt: TopAt,
): SeeThroughGround | null {
  const solids = prisms.filter((prism) => opacityOf(prism) < 1);
  if (solids.length === 0) return null;
  let topM = Number.NEGATIVE_INFINITY;
  const layers: HeightGrid[] = [];
  const bottoms: Float32Array[] = [];
  const passes: Float32Array[] = [];
  for (const frame of frames) {
    const into = {
      heights: new Float32Array(frame.cols * frame.rows).fill(Number.NaN),
      bottoms: new Float32Array(frame.cols * frame.rows).fill(Number.NaN),
      pass: new Float32Array(frame.cols * frame.rows).fill(1),
    };
    for (const prism of solids) topM = Math.max(topM, laidOn(frame, prism, topAt, into));
    layers.push({ ...frame, heights: into.heights });
    bottoms.push(into.bottoms);
    passes.push(into.pass);
  }
  return { layers, bottoms, passes, topM };
}

/** The see-through layer holding a spot, the sharpest first, and its index. */
function seeLayerAt(see: SeeThroughGround, p: GroundPoint): number {
  return see.layers.findIndex((layer) => gridHolds(layer, p));
}

/** A see-through cell at a spot of its layer: its bottom and the share of the sun it lets through. */
function cellAt(
  see: SeeThroughGround,
  index: number,
  p: GroundPoint,
): { readonly bottom: number; readonly pass: number } {
  const layer = see.layers[index] as HeightGrid;
  const c = Math.floor((p.east - layer.west) / layer.stepM);
  const r = Math.floor((p.north - layer.south) / layer.stepM);
  const i = r * layer.cols + c;
  return { bottom: see.bottoms[index]?.[i] ?? Number.NaN, pass: see.passes[index]?.[i] ?? 1 };
}

/** Under this angle a band is under the sun's lowest: the march stops there. */
const LOWEST_SLOPE = Math.tan((0.5 * Math.PI) / 180);

/**
 * A band laid into a way's bands: one that meets another letting the same share through joins it;
 * the others stay apart, so a ray through a crown's thin edge alone keeps the edge's share.
 */
function bandsWith(bands: SeeBand[], band: SeeBand): SeeBand[] {
  let merged = band;
  const apart: SeeBand[] = [];
  for (const one of bands) {
    if (one.pass !== merged.pass || one.high < merged.low || one.low > merged.high) apart.push(one);
    else
      merged = {
        low: Math.min(one.low, merged.low),
        high: Math.max(one.high, merged.high),
        pass: merged.pass,
      };
  }
  apart.push(merged);
  return apart;
}

/**
 * The bands of sky the see-through solids stand in along one way from the eye — each crown from
 * its bottom to its top, the sun under it free — and the share of the sun each lets through: read
 * as the solid map is (`site-skyline.ts`), out to `reachM`, or to where all they could stand in is
 * under the sun's lowest.
 */
export function seeAlong(
  see: SeeThroughGround,
  eye: GroundPoint & { readonly height: number },
  way: GroundPoint,
  march: SeeMarch,
): readonly SeeBand[] {
  let bands: SeeBand[] = [];
  eachSeenAlong(see, eye, way, march, (band) => {
    bands = bandsWith(bands, band);
  });
  return bands;
}

interface SeeMarch {
  readonly startM: number;
  readonly reachM: number;
  readonly stridePerM: number;
}

/** Each spot of a way that a see-through solid stands at, the nearest first, with the band of sky it takes there. */
export function eachSeenAlong(
  see: SeeThroughGround,
  eye: GroundPoint & { readonly height: number },
  way: GroundPoint,
  march: SeeMarch,
  met: (band: SeeBand, at: GroundPoint) => void,
): void {
  const rise = see.topM - eye.height;
  let d = march.startM;
  while (d <= march.reachM && rise / d > LOWEST_SLOPE) {
    const spot = { east: eye.east + way.east * d, north: eye.north + way.north * d };
    const index = seeLayerAt(see, spot);
    if (index < 0) break;
    const layer = see.layers[index] as HeightGrid;
    const top = heightAt(layer, spot);
    if (!Number.isNaN(top)) {
      const { bottom, pass } = cellAt(see, index, spot);
      const low = Number.isNaN(bottom) ? Number.NEGATIVE_INFINITY : (bottom - eye.height) / d;
      met({ low, high: (top - eye.height) / d, pass }, spot);
    }
    d += Math.max(layer.stepM / 2, d / march.stridePerM);
  }
}
