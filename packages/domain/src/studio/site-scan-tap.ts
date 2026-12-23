import type { Roof } from './document';
import type { GroundPoint } from './ground';
import type { SightAt } from './roof-scene';
import { pointInside, roofMiddle } from './roof-shape';
import type { SiteBuilding, SiteLineUp } from './site-data';
import { heightAt } from './site-grid';
import type { ScanHeightRead } from './site-heights';
import {
  buildingAt,
  gridAt,
  roofDataReadsOf,
  roofScanRangeOf,
  type SiteGrids,
} from './site-roof-reads';

/**
 * What a tap in LiDAR meets on the scan where no drawn roof stands: a scan building
 * a drawn roof stands on — that roof's sheet opens — or one no roof is drawn on, with its height
 * from its ground: one, where one roof plane fits the scan cleanly, else the scan's low and high in
 * it, as a sloped roof's sheet says; `null` where the scan reads no roof. `null` on a tree or the
 * ground. The line of sight is followed down until it meets the scan where the line-up puts it.
 */
export type ScanTapped =
  | { readonly kind: 'roof'; readonly index: number }
  | { readonly kind: 'building'; readonly building: SiteBuilding };

/** The line of sight is read from this high down to this low, this far apart. */
const SIGHT_TOP_M = 150;
const SIGHT_LOW_M = -50;
const SIGHT_STEP_M = 0.25;

/**
 * Where a line of sight first meets the scan: on the map as it lay before the line-up (`under`),
 * and where it stands in the scene, at the scan's height there (`at`, `upM`).
 */
function scanMet(
  site: SiteGrids,
  sight: SightAt,
  lineUp: SiteLineUp,
): { readonly under: GroundPoint; readonly at: GroundPoint; readonly upM: number } | null {
  for (let h = SIGHT_TOP_M; h >= SIGHT_LOW_M; h -= SIGHT_STEP_M) {
    const at = sight(h);
    if (at === null) continue;
    const under = { east: at.east - lineUp.east, north: at.north - lineUp.north };
    const grid = gridAt(site, under);
    const upM = grid === null ? null : heightAt(grid, under) + lineUp.lift;
    if (upM !== null && upM >= h) return { under, at, upM };
  }
  return null;
}

/**
 * The point of the scan a line of sight meets, as the scene draws it (Measure in LiDAR, owner
 * 2026-12-11): a neighbour's wall, a tree's crown, the ground. `null` where the sight meets no scan.
 */
export function scanPointAt(
  site: SiteGrids,
  sight: SightAt,
  lineUp: SiteLineUp,
): (GroundPoint & { readonly upM: number }) | null {
  const met = scanMet(site, sight, lineUp);
  return met === null ? null : { ...met.at, upM: met.upM };
}

export function scanTappedOf(
  site: SiteGrids,
  sight: SightAt,
  lineUp: SiteLineUp,
  roofs: readonly Pick<Roof, 'id' | 'corners'>[],
): ScanTapped | null {
  const met = scanMet(site, sight, lineUp)?.under ?? null;
  const building =
    met === null ? undefined : site.buildings.find((one) => pointInside(met, one.outline));
  if (building === undefined) return null;
  // A drawn roof stands on it by the rule its ground is read by.
  const index = roofs.findIndex(
    (roof) =>
      buildingAt(
        site,
        roofMiddle(
          roof.corners.map((c) => ({ east: c.east - lineUp.east, north: c.north - lineUp.north })),
        ),
      ) === building,
  );
  return index >= 0 ? { kind: 'roof', index } : { kind: 'building', building };
}

/** A scan building's height from its ground, read where the line-up puts the map now. */
export function scanBuildingReadOf(
  site: SiteGrids,
  building: SiteBuilding,
  lineUp: SiteLineUp,
): ScanHeightRead | null {
  const corners = building.outline.map((c) => ({
    east: c.east + lineUp.east,
    north: c.north + lineUp.north,
  }));
  const read = roofDataReadsOf([{ id: 'tapped', corners }], site, lineUp).tapped;
  if (read?.kind === 'roof' && read.clear) return { kind: 'height', heightM: read.heightM };
  const range = roofScanRangeOf(corners, site, lineUp);
  return range === null ? null : { kind: 'range', ...range };
}
