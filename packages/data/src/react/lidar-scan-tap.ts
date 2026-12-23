import type { SightAt, SiteBuilding, SiteLineUp, StudioDocument } from '@raylinea/domain';
import {
  type ScanTapped,
  type SiteGrids,
  scanBuildingReadOf,
  scanTappedOf,
} from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
import type { LidarScanCard } from './lidar-view';

/**
 * A tap in LiDAR on a scan building no roof is drawn on: a small card with the
 * scan's height there, read only, read again where the line-up puts the map now; one a drawn roof
 * stands on opens that roof's sheet instead. The card shows only where LiDAR shows the scan in 3D in
 * the Roof step, where a tap reaches it, and goes when a roof's sheet opens or the card is closed.
 */
export function useLidarScanTap(
  /** LiDAR shows its scan in 3D in the Roof step: on, the scan in, the view not the top one. */
  live: boolean,
  site: { readonly grids: SiteGrids | null; readonly lineUp: SiteLineUp },
  /** The design as LiDAR draws it: each roof at its straight-down place. */
  document: StudioDocument | null,
): {
  readonly card: LidarScanCard | null;
  readonly setTapped: (building: SiteBuilding | null) => void;
  readonly scanAt: (at: SightAt) => ScanTapped | null;
} {
  const [tapped, setTapped] = useState<SiteBuilding | null>(null);
  const { grids, lineUp } = site;
  const shown = live ? tapped : null;
  const card = useMemo(
    () =>
      shown === null || grids === null ? null : { read: scanBuildingReadOf(grids, shown, lineUp) },
    [shown, grids, lineUp],
  );
  return {
    card,
    setTapped,
    scanAt: (at) =>
      grids === null || document === null || !live
        ? null
        : scanTappedOf(grids, at, lineUp, document.roofs),
  };
}
