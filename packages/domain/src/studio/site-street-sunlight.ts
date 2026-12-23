import type { GroundBox, GroundPoint } from './ground';
import type { HeightGrid } from './site-data';
import { heightAt } from './site-grid';
import { layerAt } from './site-skyline';
import { SUN_EYE_M, type SunBlockers } from './site-sun-blockers';
import { type SunSample, seenFrom, sunShareOf } from './site-sunlight';

/**
 * Sunlight on the street's roofs (S2.6, H8, H11; the LiDAR board, I1, L3): the share of
 * the year's sun each roof metre of the scan keeps, worked out by the one shade model the roofs and
 * the chart read, from an eye just over the model's own height there — on a drawn roof, its top — so
 * the street, a roof's number and the chart cannot disagree. Only a cell a building's outline or a
 * drawn roof touches is worked: the ground is no roof. A metre not worked has none (`NaN`).
 */

/** The street's grid: its south-west corner, its cell, and how many cells across and up. */
export interface StreetBox {
  readonly west: number;
  readonly south: number;
  readonly cellM: number;
  readonly cols: number;
  readonly rows: number;
}

/** A band of the street's rows, worked at once: the Web Worker sends them back as they come. */
export interface StreetSunlightBand {
  readonly fromRow: number;
  readonly rows: number;
  /** Row after row, west to east, from the band's south row; `NaN` where the model has no ground. */
  readonly shares: Float32Array;
}

/** The street is read a metre a cell, as the roofs are; the page draws it smooth between them. */
const STREET_CELL_M = 1;
/** A weak phone works only round the roofs, this far out. */
const ROOFS_ROOM_M = 1;

/**
 * The street's grid: over every grid of the scan; on a weak phone, over the roofs alone with a
 * metre round them (`roofs`); `null` with no scan.
 */
export function streetBoxOf(
  grids: readonly HeightGrid[],
  roofs: GroundBox | null,
): StreetBox | null {
  if (grids.length === 0) return null;
  const box =
    roofs === null
      ? {
          west: Math.min(...grids.map((grid) => grid.west)),
          south: Math.min(...grids.map((grid) => grid.south)),
          east: Math.max(...grids.map((grid) => grid.west + grid.cols * grid.stepM)),
          north: Math.max(...grids.map((grid) => grid.south + grid.rows * grid.stepM)),
        }
      : {
          west: roofs.west - ROOFS_ROOM_M,
          south: roofs.south - ROOFS_ROOM_M,
          east: roofs.east + ROOFS_ROOM_M,
          north: roofs.north + ROOFS_ROOM_M,
        };
  return {
    west: box.west,
    south: box.south,
    cellM: STREET_CELL_M,
    cols: Math.ceil((box.east - box.west) / STREET_CELL_M),
    rows: Math.ceil((box.north - box.south) / STREET_CELL_M),
  };
}

/** A cell's edge is pulled in this far, so an outline that only runs along it touches no cell past it. */
const EDGE_IN_M = 1e-6;

/** The point is inside the outline (even-odd), its edges counted out. */
function insideOutline(outline: readonly GroundPoint[], east: number, north: number): boolean {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i, i += 1) {
    const a = outline[i] as GroundPoint;
    const b = outline[j] as GroundPoint;
    if (
      a.north > north !== b.north > north &&
      east < ((b.east - a.east) * (north - a.north)) / (b.north - a.north) + a.east
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** The segment crosses the open box (Liang–Barsky). */
function segmentCrosses(a: GroundPoint, b: GroundPoint, box: GroundBox): boolean {
  let enter = 0;
  let leave = 1;
  const de = b.east - a.east;
  const dn = b.north - a.north;
  const sides: readonly (readonly [number, number])[] = [
    [-de, a.east - box.west],
    [de, box.east - a.east],
    [-dn, a.north - box.south],
    [dn, box.north - a.north],
  ];
  for (const [p, q] of sides) {
    if (p === 0) {
      if (q <= 0) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) enter = Math.max(enter, t);
    else leave = Math.min(leave, t);
    if (enter > leave) return false;
  }
  return true;
}

/** The outline and the cell share some ground: a corner in it, an edge across it, or it inside. */
function touches(outline: readonly GroundPoint[], cell: GroundBox): boolean {
  const middle = { east: (cell.west + cell.east) / 2, north: (cell.south + cell.north) / 2 };
  if (insideOutline(outline, middle.east, middle.north)) return true;
  return outline.some((a, i) => {
    const b = outline[(i + 1) % outline.length] as GroundPoint;
    return segmentCrosses(a, b, cell);
  });
}

/**
 * The street's roof cells (L3): 1 where a building's outline or a drawn roof touches the cell — a
 * roof under a metre wide still gets its cell — else 0. Row after row from the box's south row.
 */
export function roofCellsOf(
  box: StreetBox,
  outlines: readonly (readonly GroundPoint[])[],
): Uint8Array {
  const cells = new Uint8Array(box.cols * box.rows);
  for (const outline of outlines) {
    if (outline.length >= 3) markTouched(box, outline, cells);
  }
  return cells;
}

/** Every cell of the box one outline touches, marked 1 in `cells`. */
function markTouched(box: StreetBox, outline: readonly GroundPoint[], cells: Uint8Array): void {
  const colOf = (east: number) => Math.floor((east - box.west) / box.cellM);
  const rowOf = (north: number) => Math.floor((north - box.south) / box.cellM);
  const fromCol = Math.max(0, colOf(Math.min(...outline.map((p) => p.east))));
  const toCol = Math.min(box.cols - 1, colOf(Math.max(...outline.map((p) => p.east))));
  const fromRow = Math.max(0, rowOf(Math.min(...outline.map((p) => p.north))));
  const toRow = Math.min(box.rows - 1, rowOf(Math.max(...outline.map((p) => p.north))));
  for (let row = fromRow; row <= toRow; row += 1) {
    for (let col = fromCol; col <= toCol; col += 1) {
      const at = row * box.cols + col;
      if (cells[at] === 1) continue;
      const west = box.west + col * box.cellM;
      const south = box.south + row * box.cellM;
      const cell = {
        west: west + EDGE_IN_M,
        east: west + box.cellM - EDGE_IN_M,
        south: south + EDGE_IN_M,
        north: south + box.cellM - EDGE_IN_M,
      };
      if (touches(outline, cell)) cells[at] = 1;
    }
  }
}

/**
 * Rows `fromRow` to `fromRow + rows` of the street's sunlight: only the roof cells (`cells`, from
 * `roofCellsOf`) where given, else every cell.
 */
export function streetSunlightOf(
  blockers: SunBlockers,
  box: StreetBox,
  fromRow: number,
  rows: number,
  samples: readonly SunSample[],
  cells: Uint8Array | null = null,
): StreetSunlightBand {
  const shares = new Float32Array(rows * box.cols).fill(Number.NaN);
  for (let row = 0; row < rows; row += 1) {
    const north = box.south + (fromRow + row + 0.5) * box.cellM;
    for (let col = 0; col < box.cols; col += 1) {
      if (cells !== null && cells[(fromRow + row) * box.cols + col] !== 1) continue;
      const at = { east: box.west + (col + 0.5) * box.cellM, north };
      const layer = layerAt(blockers, at);
      if (layer === null) continue;
      const height = heightAt(layer, at);
      if (Number.isNaN(height)) continue;
      const eye = { ...at, height: height + SUN_EYE_M };
      shares[row * box.cols + col] = sunShareOf(
        seenFrom(blockers, eye),
        samples,
        blockers.sky.share,
      );
    }
  }
  return { fromRow, rows, shares };
}
