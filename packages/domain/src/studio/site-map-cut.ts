import type { GroundBox, GroundPoint } from './ground';
import type { RoofScene } from './roof-scene';
import { pointInside } from './roof-shape';
import type { HeightGrid, SiteLineUp } from './site-data';
import { distanceToRing, ringBox } from './site-grid';

/**
 * The height map cut out under the person's drawn roofs (roof step S1): the one rule
 * the 3D shadows' caster and the shade model both cut by, so they see the same map. The model of
 * the drawn roofs stands in for what is cut.
 */

/** A drawn roof as the map is cut for it: its outline, its top and how far past its walls. */
export interface RoofCut {
  readonly outline: readonly GroundPoint[];
  readonly topM: number;
  readonly marginM: number;
  /**
   * A found crown's cut: inside its round too, only what stands no higher than its own top — a
   * crown over a taller wall, or a round a little off the scan, never takes a building with it.
   */
  readonly upToTop?: true;
  /**
   * With `upToTop`: the scan's buildings by it, where the line-up puts them, whose cells it never
   * cuts — a found round moved, or a little off the scan, never takes a low roof beside it.
   */
  readonly spares?: readonly (readonly GroundPoint[])[];
}

/**
 * The cuts with each found crown's buildings to spare (`RoofCut.spares`): the scan's buildings whose
 * outline meets the crown's box, its margin in, where the line-up puts them now.
 */
export function cutsSparingBuildings(
  cuts: readonly RoofCut[],
  buildings: readonly { readonly outline: readonly GroundPoint[] }[],
  lineUp: SiteLineUp,
): RoofCut[] {
  return cuts.map((cut) => {
    if (cut.upToTop !== true) return cut;
    const box = ringBox(cut.outline, cut.marginM);
    const spares = buildings
      .map((building) =>
        building.outline.map((p) => ({
          east: p.east + lineUp.east,
          north: p.north + lineUp.north,
        })),
      )
      .filter((outline) => {
        const b = ringBox(outline, 0);
        return (
          b.west <= box.east && b.east >= box.west && b.south <= box.north && b.north >= box.south
        );
      });
    return spares.length === 0 ? cut : { ...cut, spares };
  });
}

/** Each drawn roof's cut: its outline and its top, in the design's order. */
export function roofCutsOf(
  roofs: readonly { readonly corners: readonly GroundPoint[] }[],
  levels: RoofScene['levels'],
): RoofCut[] {
  return roofs.map((roof, index) => ({
    outline: roof.corners,
    topM: levels[index]?.topM ?? 0,
    marginM: CUT_MARGIN_M,
  }));
}

/**
 * The map's cells this near a drawn roof's outline are its own wall, a cell astride it or the
 * map's offset from the picture: left in, they throw jagged shade down the model's own walls and
 * stand as spikes in front of them in LiDAR. A map's edge spreads up to about 1.5 m past the wall
 * it reads.
 */
const CUT_MARGIN_M = 2;
/** A cell by the wall this much over the roof's top is a taller neighbour's wall: it stays. */
const TALLER_M = 0.5;
/**
 * The map is read for the cut a cell this size a side: the 3D shadows' caster and the shade model
 * judge a roof's own top and walls on the same cells.
 */
export const CUT_CELL_M = 0.5;
/** An outline of fewer corners holds no ground. */
const OUTLINE_MIN = 3;

/** The cuts that hold ground: an outline of fewer corners cuts nothing. */
export const cutsWithGround = (cuts: readonly RoofCut[]): RoofCut[] =>
  cuts.filter((cut) => cut.outline.length >= OUTLINE_MIN);

/**
 * A height map read a cell `step` a side, standing where the person lined it up: cell (c, r)'s
 * corner at `east0 + c * step`, `north0 + r * step`; its height as the map reads it, not lifted.
 */
export interface PlacedCells {
  readonly cols: number;
  readonly rows: number;
  readonly step: number;
  readonly east0: number;
  readonly north0: number;
  readonly lift: number;
  heightAt(col: number, row: number): number;
}

/** The map read every `cellM` (its own cells at the least), where the line-up puts it. */
export function placedCellsOf(
  grid: HeightGrid,
  lineUp: SiteLineUp,
  cellM = grid.stepM,
): PlacedCells {
  const every = Math.max(1, Math.round(cellM / grid.stepM));
  return {
    cols: Math.floor(grid.cols / every),
    rows: Math.floor(grid.rows / every),
    step: grid.stepM * every,
    east0: grid.west + lineUp.east,
    north0: grid.south + lineUp.north,
    lift: lineUp.lift,
    heightAt: (c, r) => grid.heights[r * every * grid.cols + c * every] ?? Number.NaN,
  };
}

/** The highest the map reads inside an outline, lifted, where the line-up puts the map's points. */
function mapTopInside(cells: PlacedCells, outline: readonly GroundPoint[]): number {
  const { cols, rows, step, east0, north0, lift } = cells;
  const box = ringBox(outline, 0);
  const from = (metres: number, origin: number) => Math.floor((metres - origin) / step);
  let top = Number.NEGATIVE_INFINITY;
  const lastRow = Math.min(rows - 1, from(box.north, north0) + 1);
  const lastCol = Math.min(cols - 1, from(box.east, east0) + 1);
  for (let r = Math.max(0, from(box.south, north0)); r <= lastRow; r += 1) {
    for (let c = Math.max(0, from(box.west, east0)); c <= lastCol; c += 1) {
      const h = cells.heightAt(c, r);
      const at = { east: east0 + c * step, north: north0 + r * step };
      if (!Number.isNaN(h) && pointInside(at, outline)) top = Math.max(top, h + lift);
    }
  }
  return top;
}

/**
 * The highest a cell against a drawn roof's walls may stand and still be cut as that roof's own:
 * the roof's top or the highest the map reads inside it (a ridge or a parapet the model draws as
 * well), whichever is higher, and a little more; a taller cell is a neighbour's wall and stays.
 */
export function mapCutTopOf(cut: RoofCut, cells: PlacedCells): number {
  if (cut.upToTop === true) return cut.topM + TALLER_M;
  return Math.max(cut.topM, mapTopInside(cells, cut.outline)) + TALLER_M;
}

/**
 * The cut of the map under each drawn roof, with the box past which it cuts nothing: whether a
 * cell placed at `at`, standing `highM` (lifted), is that roof's own — inside it, or against its walls and no taller than the highest the map
 * reads inside the roof (a ridge or a parapet the model draws as well) by more than a taller
 * neighbour would. The model stands in for what is cut.
 */
export function mapCutsOf(
  cuts: readonly RoofCut[],
  cells: PlacedCells,
): { readonly box: GroundBox; readonly cut: (at: GroundPoint, highM: number) => boolean }[] {
  return cutsWithGround(cuts).map((roofCut) => {
    const { outline, marginM } = roofCut;
    const box = ringBox(outline, marginM);
    const ownTopM = mapCutTopOf(roofCut, cells);
    const cut = (at: GroundPoint, highM: number) =>
      at.east >= box.west &&
      at.east <= box.east &&
      at.north >= box.south &&
      at.north <= box.north &&
      (roofCut.upToTop === true
        ? highM <= ownTopM &&
          (pointInside(at, outline) || distanceToRing(at, outline) <= marginM) &&
          !(roofCut.spares ?? []).some((spare) => pointInside(at, spare))
        : pointInside(at, outline) || (highM <= ownTopM && distanceToRing(at, outline) <= marginM));
    return { box, cut };
  });
}

/** The cut as one test: whether any drawn roof cuts a cell placed at `at`, standing `highM`. */
export function mapCutOf(
  cuts: readonly RoofCut[],
  cells: PlacedCells,
): (at: GroundPoint, highM: number) => boolean {
  const cutters = mapCutsOf(cuts, cells);
  return (at, highM) => cutters.some(({ cut }) => cut(at, highM));
}
