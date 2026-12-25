import type { Coordinate } from '../format/areas';
import type { Roof } from './document';
import type { GroundPoint } from './ground';
import { pointInside, roofMiddle } from './roof-shape';
import type { HeightGridWire, SiteBuilding, SiteLineUp } from './site-data';
import {
  cellsInBox,
  cellsInside,
  distanceToRing,
  gridFromWire,
  gridHolds,
  type HeightGrid,
  percentile,
  ringBox,
} from './site-grid';
import { partlyOnBuilding, type RoofDataRead } from './site-heights';
import { liesOnOutlines, outlinesOf, shareOnOutlines } from './site-outline-cover';
import { EDGE_INSET_M, roofFitOf } from './site-roof-fit';
import type { SunBlockers } from './site-sun-blockers';
import type { RoofSunlight } from './site-sun-shown';
import { roofSunlightOf, yearSunSamples } from './site-sunlight';

/**
 * What the height map reads inside each drawn roof, worked in the studio's
 * Web Worker: the sharp grid that holds the roof (else the metre one), its building's ground, and
 * the person's line-up — the map moved under the roof and lifted, never the roof.
 */

/** The site data's grids read back, each sharp grid with its metre one. */
export interface SiteGrids {
  readonly areas: readonly { readonly grid: HeightGrid; readonly surround: HeightGrid }[];
  readonly buildings: readonly SiteBuilding[];
}

/** A roof whose middle lies this close to a building's wall stands on that building's ground. */
const NEAR_BUILDING_M = 3;

/** The site data's grids as they came; an area whose bytes do not fill it is left out. */
export function siteGridsOf(
  areas: readonly { readonly grid: HeightGridWire; readonly surround: HeightGridWire }[],
  buildings: readonly SiteBuilding[],
): SiteGrids {
  const read = areas.flatMap((area) => {
    const grid = gridFromWire(area.grid);
    const surround = gridFromWire(area.surround);
    return grid === null || surround === null ? [] : [{ grid, surround }];
  });
  return { areas: read, buildings };
}

/** The sharpest grid that holds a point. */
export function gridAt(site: SiteGrids, p: GroundPoint): HeightGrid | null {
  return (
    site.areas.find((area) => gridHolds(area.grid, p))?.grid ??
    site.areas.find((area) => gridHolds(area.surround, p))?.surround ??
    null
  );
}

/** The building a spot stands on: the one that holds it, else the nearest within reach; else none. */
export function buildingAt(site: SiteGrids, p: GroundPoint): SiteBuilding | null {
  const on = site.buildings.find((building) => pointInside(p, building.outline));
  if (on !== undefined) return on;
  let best: SiteBuilding | null = null;
  let far = NEAR_BUILDING_M;
  for (const building of site.buildings) {
    const away = distanceToRing(p, building.outline);
    if (away <= far) {
      far = away;
      best = building;
    }
  }
  return best;
}

/** Round a roof with no building near, its ground is read off the map this far out. */
const OPEN_REACH_M = 15;
/** The share up the open cells the ground is read at: low, as trees and cars stand on it. */
const OPEN_SHARE = 0.1;

/**
 * The ground a roof stands on: its building's, else the nearest building's within reach, else
 * the low cells of the map round it — never the site's datum, which may lie metres off on a hill.
 */
function groundAt(
  site: SiteGrids,
  grid: HeightGrid,
  corners: readonly GroundPoint[],
  p: GroundPoint,
): number {
  const on = buildingAt(site, p);
  if (on !== null) return on.groundM;
  const around = cellsInBox(grid, ringBox(corners, OPEN_REACH_M)).filter(
    (cell) => !pointInside(cell, corners),
  );
  const low = percentile(
    around.map((cell) => cell.height),
    OPEN_SHARE,
  );
  return Number.isNaN(low) ? 0 : low;
}

/**
 * The ground each roof stands on, in the map's own metres, never lifted: its
 * building's, read under the roof on the ground it stands on — a roof on a roof, or a part of one,
 * stands on its root's. The map moved by the line-up is read where it lies now; a roof off the map
 * stands on the datum. LiDAR's model and the shade model stand each roof there.
 */
export function roofGroundsOf(
  roofs: readonly Pick<Roof, 'id' | 'corners' | 'on' | 'partOf'>[],
  site: SiteGrids,
  lineUp?: SiteLineUp,
): number[] {
  const shift = lineUp ?? { east: 0, north: 0, lift: 0 };
  const byId = new Map(roofs.map((roof) => [roof.id, roof]));
  const rootOf = (roof: (typeof roofs)[number]) => {
    let at = roof;
    const seen = new Set<string>();
    while (!seen.has(at.id)) {
      seen.add(at.id);
      const under = byId.get(at.on ?? at.partOf ?? '');
      if (under === undefined) break;
      at = under;
    }
    return at;
  };
  return roofs.map((roof) => {
    const corners = rootOf(roof).corners.map((c) => ({
      east: c.east - shift.east,
      north: c.north - shift.north,
    }));
    const middle = roofMiddle(corners);
    const grid = gridAt(site, middle);
    return grid === null ? 0 : groundAt(site, grid, corners, middle);
  });
}

/**
 * The scan's low and high inside a roof (board frame 14): the 10th and 90th of its
 * cells above the ground it stands on, for a sloped roof, whose height is a slope; `null` where the
 * map does not reach it.
 */
export function roofScanRangeOf(
  corners: readonly GroundPoint[],
  site: SiteGrids,
  lineUp: SiteLineUp,
): { readonly lowM: number; readonly highM: number } | null {
  const under = corners.map((c) => ({ east: c.east - lineUp.east, north: c.north - lineUp.north }));
  const middle = roofMiddle(under);
  const grid = gridAt(site, middle);
  if (grid === null) return null;
  const ground = groundAt(site, grid, under, middle) - lineUp.lift;
  const heights = cellsInside(grid, under).map((cell) => cell.height - ground);
  if (heights.length < RANGE_CELLS_MIN) return null;
  return {
    lowM: Math.round(percentile(heights, RANGE_LOW) * 10) / 10,
    highM: Math.round(percentile(heights, RANGE_HIGH) * 10) / 10,
  };
}

const RANGE_CELLS_MIN = 8;
const RANGE_LOW = 0.1;
const RANGE_HIGH = 0.9;

/**
 * Each roof's read, by roof id; a roof the map does not reach reads nothing. One partly off the map's
 * buildings is read on them alone: the trees and the ground beside its building are not the roof.
 */
export function roofDataReadsOf(
  roofs: readonly Pick<Roof, 'id' | 'corners'>[],
  site: SiteGrids,
  lineUp?: SiteLineUp,
): Record<string, RoofDataRead> {
  const shift = lineUp ?? { east: 0, north: 0, lift: 0 };
  const reads: Record<string, RoofDataRead> = {};
  const outlines = outlinesOf(site.buildings.map((building) => building.outline));
  for (const roof of roofs) {
    // The map moved by the line-up: a spot of the roof reads the map where it lay before the move.
    const corners = roof.corners.map((c) => ({
      east: c.east - shift.east,
      north: c.north - shift.north,
    }));
    const middle = roofMiddle(corners);
    const grid = gridAt(site, middle);
    if (grid === null) continue;
    const onBuilding = shareOnOutlines(corners, outlines, EDGE_INSET_M);
    const fit = roofFitOf(
      grid,
      corners,
      groundAt(site, grid, corners, middle) - shift.lift,
      partlyOnBuilding(onBuilding) ? (cell) => liesOnOutlines(cell, outlines) : undefined,
    );
    if (fit === null) continue;
    reads[roof.id] =
      fit.kind === 'no_building'
        ? fit
        : {
            kind: 'roof',
            heightM: fit.heightM,
            deckM: fit.deckM,
            slopeDeg: fit.slopeDeg,
            facingDeg: fit.facingDeg,
            clear: fit.clear,
            onBuilding,
          };
  }
  return reads;
}

/**
 * Each roof's sunlight (board G24) on the site's shade model, for the year's sun at the site. The
 * roofs come in the design's order, at the places the model stands them; a roof no layer of the map
 * reaches has none.
 */
export function roofsSunlightOf(
  blockers: SunBlockers,
  roofs: readonly Pick<Roof, 'id' | 'corners'>[],
  place: Coordinate,
  year: number,
): Record<string, RoofSunlight> {
  const samples = yearSunSamples(place, year);
  const sunlight: Record<string, RoofSunlight> = {};
  roofs.forEach((roof, index) => {
    const read = roofSunlightOf(blockers, index, roof.corners, samples);
    if (read.cells.length > 0) sunlight[roof.id] = read;
  });
  return sunlight;
}

/** A building of the scan a drawn roof stands on: its outline where it lies now, and its ground. */
export interface OwnBuilding {
  readonly outline: readonly GroundPoint[];
  readonly footM: number;
}

/**
 * The scan's buildings the drawn roofs stand on, each once: the building under
 * each roof's middle, by the rule its ground is read by, where the line-up puts the map now and
 * lifted with it. A roof on open ground has none.
 */
export function ownBuildingsOf(
  site: SiteGrids,
  roofs: readonly { readonly corners: readonly GroundPoint[] }[],
  lineUp: SiteLineUp,
): OwnBuilding[] {
  const own = new Set<SiteBuilding>();
  for (const roof of roofs) {
    const middle = roofMiddle(
      roof.corners.map((c) => ({ east: c.east - lineUp.east, north: c.north - lineUp.north })),
    );
    const building = buildingAt(site, middle);
    if (building !== null) own.add(building);
  }
  return [...own].map((building) => ({
    outline: building.outline.map((c) => ({
      east: c.east + lineUp.east,
      north: c.north + lineUp.north,
    })),
    footM: building.groundM + lineUp.lift,
  }));
}
