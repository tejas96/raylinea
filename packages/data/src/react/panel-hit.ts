import type { GroundPoint, ModelPoint, SightAt } from '@raylinea/domain';
import { insideRings } from '@raylinea/domain/studio-kernel';
import type { PanelRowShown } from './panel-row-shown';

/** Finds the panel under a finger by the maths, in the top view and in 3D alike. */

/** A line of sight is read at two heights this far apart: both under any camera. */
const SPAN_M = 1;

type Vector = readonly [east: number, north: number, up: number];
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const way = (of: {
  readonly east: number;
  readonly north: number;
  readonly up: number;
}): Vector => [of.east, of.north, of.up];

/** Where a sight meets the plane through a point, square to `normal`; `null` where it runs along it. */
export function sightMeets(sight: SightAt, at: ModelPoint, normal: Vector): ModelPoint | null {
  const [low, high] = [sight(0), sight(SPAN_M)];
  if (low === null) return null;
  const top: GroundPoint = high ?? low;
  const run: Vector = [top.east - low.east, top.north - low.north, SPAN_M];
  const into = dot(run, normal);
  if (Math.abs(into) < 1e-9) return null;
  const from: Vector = [at.east - low.east, at.north - low.north, at.up];
  const share = dot(from, normal) / into;
  return {
    east: low.east + run[0] * share,
    north: low.north + run[1] * share,
    up: SPAN_M * share,
  };
}

export interface PanelHit {
  readonly row: string;
  readonly cell: number;
}

/**
 * How high a sight meets one panel; `null` where it goes past it. `below`: the top view's point. The thin
 * line between two panels is theirs, half each: a press on it is a press on the row.
 */
function metAt(
  { size, gapM, model }: PanelRowShown,
  panel: PanelRowShown['model']['panels'][number],
  sight: SightAt,
  below: GroundPoint | null,
): number | null {
  const side = model.sides[panel.side];
  if (side === undefined) return null;
  const flat = below !== null;
  const meets = flat ? { ...below, up: 0 } : sightMeets(sight, panel.at, way(side.normal));
  if (meets === null) return null;
  const off: Vector = [
    meets.east - panel.at.east,
    meets.north - panel.at.north,
    flat ? 0 : meets.up - panel.at.up,
  ];
  // Seen from above a tilted panel is shorter up its tilt: both are read on the map.
  const up: Vector = flat ? [side.up.east, side.up.north, 0] : way(side.up);
  const seen = flat ? dot(up, up) : 1;
  const on =
    Math.abs(dot(off, way(side.along))) <= (size.alongM + gapM) / 2 &&
    Math.abs(dot(off, up)) <= ((size.upM + gapM) / 2) * seen;
  return on ? meets.up : null;
}

/**
 * The panel a sight meets first; `flat`: the top view, where each lies on the map. The highest one
 * met wins: it stands before the others on a line that comes from above.
 */
export function panelHitOf(
  rows: readonly PanelRowShown[],
  sight: SightAt,
  flat: boolean,
): PanelHit | null {
  let best: (PanelHit & { readonly up: number }) | null = null;
  const below = flat ? sight(0) : null;
  if (flat && below === null) return null;
  for (const row of rows) {
    for (const panel of row.model.panels) {
      const up = metAt(row, panel, sight, below);
      if (up === null || (best !== null && up <= best.up)) continue;
      best = { row: row.id, cell: panel.cell, up };
    }
  }
  return best === null ? null : { row: best.row, cell: best.cell };
}

/** The panel under a press, else one a finger's width off it: a row is often thinner than a finger. */
export function panelNear(
  rows: readonly PanelRowShown[],
  sight: SightAt,
  near: readonly SightAt[],
  flat: boolean,
): PanelHit | null {
  for (const each of [sight, ...near]) {
    const hit = panelHitOf(rows, each, flat);
    if (hit !== null) return hit;
  }
  return null;
}

/** A row is under a box once this share of its panels is. */
const UNDER_SHARE = 0.5;

/** The rows under a box on the screen, by the sight at each of its corners, read at each panel's height. */
export function rowsUnderBox(
  rows: readonly PanelRowShown[],
  corners: readonly SightAt[],
): ReadonlySet<string> {
  const quads = new Map<number, readonly GroundPoint[]>();
  const quadAt = (up: number) => {
    const known = quads.get(up);
    if (known !== undefined) return known;
    const quad = corners.flatMap((sight) => sight(up) ?? []);
    quads.set(up, quad);
    return quad;
  };
  const under = rows.filter(({ model: { panels } }) => {
    const inBox = panels.filter(({ at }) => insideRings(at, [quadAt(at.up)])).length;
    return panels.length > 0 && inBox >= panels.length * UNDER_SHARE;
  });
  return new Set(under.map(({ id }) => id));
}
