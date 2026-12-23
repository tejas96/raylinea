import type { GroundPoint, RoofScene, SiteLineUp } from '@raylinea/domain';
import {
  CUT_CELL_M,
  cutsSparingBuildings,
  cutsWithGround,
  mapCutTopOf,
  placedCellsOf,
  type RoofCut,
  roofCutsOf,
  type SiteGrids,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { LidarCut, LidarCuts } from './lidar-view';

/**
 * LiDAR's cuts: each of domain's map cuts as the scan's shader reads it, on the
 * cells the shade model judges by, where the scan lies now.
 */
function lidarCutsOf(
  cuts: readonly RoofCut[],
  grids: SiteGrids | null,
  lineUp: SiteLineUp,
): LidarCut[] {
  const cells = (grids?.areas ?? []).map((area) => placedCellsOf(area.grid, lineUp, CUT_CELL_M));
  return cutsWithGround(cuts).map((cut) => ({
    outline: cut.outline,
    reachM: cut.marginM,
    keepUpToM: Math.max(cut.topM, ...cells.map((placed) => mapCutTopOf(cut, placed))),
    allInside: cut.upToTop !== true,
    spares: cut.spares ?? [],
  }));
}

/**
 * Where LiDAR's scan is pressed flat: under the drawn roofs as shown, each to its own top, and
 * under each found thing turned to cast no shade — by the same cut the shade numbers make.
 */
export function useLidarCuts(
  shown: { readonly roofs: readonly { readonly corners: readonly GroundPoint[] }[] } | null,
  scene: Pick<RoofScene, 'levels'>,
  site: { readonly grids: SiteGrids | null },
  objects: { readonly shadeCuts: readonly RoofCut[] },
  /** Where the scan lies now. */
  scan: { readonly lineUp: SiteLineUp },
): LidarCuts {
  const roofs = shown?.roofs;
  const { levels } = scene;
  const { grids } = site;
  const shade = objects.shadeCuts;
  const { lineUp } = scan;
  return useMemo(
    () => ({
      roofs: lidarCutsOf(roofCutsOf(roofs ?? [], levels), grids, lineUp),
      shade: lidarCutsOf(
        cutsSparingBuildings(shade, grids?.buildings ?? [], lineUp),
        grids,
        lineUp,
      ),
    }),
    [roofs, levels, shade, grids, lineUp],
  );
}
