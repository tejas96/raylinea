'use client';
import type { SiteDataWire, SkyPicturePiece } from '@raylinea/contracts';
import { type Read, roofsOn, type SiteLineUp, type StudioDocument } from '@raylinea/domain';
import type { BuildingScanFit, DrawnBuilding } from '@raylinea/domain/studio-kernel';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import type { LidarMesh, LidarScan } from './lidar-view';
import type { HeightLayer } from './site-layer';
import { type SiteFitReader, SiteReaderContext, type SiteScanReader } from './site-readers';
import { useConnection } from './use-connection';
import { useTenantId } from './use-tenant-id';

/**
 * LiDAR's scan: whether it is here, the straight-down photo it wears, and where it
 * sees each drawn building — asked off the page's thread while LiDAR is on, again when a roof or the
 * line-up changes, an answer to an older ask dropped.
 */

/** Where LiDAR stands: the scan in, on its way, unreached, or none at this place. */
export function scanOf(read: Read<SiteDataWire>): LidarScan {
  if (read.kind === 'loading') return 'coming';
  if (read.kind !== 'ready') return 'unreached';
  const data = read.value;
  return data.source === 'google_solar' && data.areas.length > 0 ? 'in' : 'none';
}

/**
 * Where LiDAR stands as shown: the scan is in once its mesh is built, and until then its looks and
 * Move wait; maths that broke offline is said as offline.
 */
function shownScanOf(scan: LidarScan, failed: boolean, online: boolean, built: boolean): LidarScan {
  if (scan !== 'in') return scan;
  if (failed) return online ? 'failed' : 'unreached';
  return built ? 'in' : 'coming';
}

/** The scan's mesh, built once for the grids while LiDAR is on and kept for the opening. */
function useScanMesh(
  on: boolean,
  layers: readonly HeightLayer[],
  reader: SiteScanReader,
  failed: boolean,
  fail: () => void,
): LidarMesh | null {
  const [built, setBuilt] = useState<{ readonly of: object; readonly mesh: LidarMesh } | null>(
    null,
  );
  const ready = built !== null && built.of === layers;
  useEffect(() => {
    if (!on || ready || failed || layers.length === 0) return;
    let live = true;
    void reader(layers.map(({ grid, skip }) => ({ grid, skip }))).then((mesh) => {
      if (!live) return;
      if (mesh === null) fail();
      else setBuilt({ of: layers, mesh });
    });
    return () => {
      live = false;
    };
  }, [on, ready, failed, layers, reader, fail]);
  return ready ? built.mesh : null;
}

export function useLidarScan(input: {
  readonly designId: string;
  /** The scan and its photo are built: while LiDAR is on. */
  readonly on: boolean;
  /** Where the scan sees each drawn building is read: LiDAR alone. */
  readonly fitting: boolean;
  readonly read: Read<SiteDataWire>;
  readonly document: StudioDocument | null;
  readonly buildings: readonly DrawnBuilding[];
  readonly lineUp: SiteLineUp;
  /** Every area's grids: the scan's mesh is built from them. */
  readonly layers: readonly HeightLayer[];
}): {
  readonly scan: LidarScan;
  readonly mesh: LidarMesh | null;
  readonly photo: readonly SkyPicturePiece[] | null;
  readonly fits: readonly BuildingScanFit[] | null;
  /** After the scan's maths broke (its worker failed): ask again. */
  readonly retry: () => void;
} {
  const { on, read, document, buildings, lineUp } = input;
  const repositories = useRepositories();
  const readers = useContext(SiteReaderContext);
  const tenantId = useTenantId();
  const scan = scanOf(read);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  // Offline, the scan's maths cannot start: that is said as offline, and the connection coming
  // back asks again on its own.
  const { online } = useConnection();
  useEffect(() => {
    if (online) setFailed(false);
  }, [online]);
  const live = on && scan === 'in';
  // Only LiDAR reads the fits: no fit is worked in the top view, nor in the plain 3D view.
  const fitting = input.fitting && scan === 'in';
  // The straight-down photo: the sky picture route's, the same read the picture panel shows.
  const photoQuery = useQuery({
    queryKey: [...queryKeys.studio.design(tenantId, input.designId), 'sky-picture', true],
    queryFn: ({ signal }) =>
      repositories.studio.skyPicture(input.designId, signal, 'straight_down'),
    enabled: tenantId !== '' && live,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
  const photo = photoQuery.data?.kind === 'picture' ? photoQuery.data.pieces : null;

  const wire = read.kind === 'ready' ? read.value : null;
  const ask = useMemo((): Parameters<SiteFitReader>[0] | null => {
    if (wire === null || document === null) return null;
    // The scan lies at the straight-down places: each roof is fitted at its place there, whatever
    // picture shows.
    const down = roofsOn(document, 'straight_down');
    const shape = (i: number) => {
      const roof = down[i];
      return roof === undefined ? [] : [{ id: roof.id, corners: roof.corners }];
    };
    return {
      areas: wire.areas,
      buildings: wire.buildings,
      drawn: buildings.map((building) => ({
        ground: building.roofs.flatMap(shape),
        members: building.members.flatMap(shape),
      })),
      lineUp,
    };
  }, [wire, document, buildings, lineUp]);
  // The fits and the ask they answer: they count only for the roofs and the line-up asked of.
  const [answered, setAnswered] = useState<FitsAnswered | null>(null);
  useEffect(() => {
    // Off and not wanted, they are forgotten.
    if (!on) {
      setAnswered(null);
      return;
    }
    if (!fitting || failed || ask === null) return;
    let current = true;
    void readers.fits(ask).then((answer) => {
      if (!current) return;
      if (answer.length === ask.drawn.length) setAnswered({ ask, fits: answer });
      // A broken worker answers nothing for buildings that stand: the scan failed.
      else if (ask.drawn.length > 0) fail();
    });
    return () => {
      current = false;
    };
  }, [on, fitting, failed, ask, readers, fail]);
  const mesh = useScanMesh(live, input.layers, readers.scan, failed, fail);
  // A move made since they were worked out leaves them stale: Match waits for the new ones.
  const fits = answered !== null && answered.ask === ask ? answered.fits : null;
  const shown = shownScanOf(scan, failed, online, mesh !== null);
  return {
    scan: shown,
    photo,
    fits,
    mesh,
    retry: () => setFailed(false),
  };
}

/** The fits answered, and the ask they answer. */
interface FitsAnswered {
  readonly ask: Parameters<SiteFitReader>[0];
  readonly fits: readonly BuildingScanFit[];
}
