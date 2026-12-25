'use client';
import type { SiteDataWire, SkyPictureWire } from '@raylinea/contracts';
import {
  HEIGHT_DATA_QUALITIES,
  type HeightDataQuality,
  type Read,
  type Roof,
  type SiteLineUp,
  type SiteReads,
} from '@raylinea/domain';
import { roofGroupsOf, snappedRadius } from '@raylinea/domain/studio-kernel';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { useRead } from './read';
import type { SiteRoofReader } from './site-readers';
import { useTenantId } from './use-tenant-id';

/**
 * The site data a studio opens with: fetched once the design's place is
 * known, again when a roof is drawn where no call has reached — after that roof is saved, since the
 * api reads the stored roofs — and each drawn roof read on it off the screen's thread.
 */

type RoofShape = Pick<Roof, 'id' | 'corners'>;

/**
 * Where the calls for these roofs stand, in the api's own steps: a roof drawn or stretched past
 * them asks again; a corner moved a metre inside them does not.
 */
function coverageOf(roofs: readonly Roof[]): string {
  const standing = roofs.filter((roof) => roof.on === undefined && roof.partOf === undefined);
  return roofGroupsOf(standing.map((roof) => roof.corners))
    .map(
      (group) =>
        `${Math.round(group.middle.east)},${Math.round(group.middle.north)},${snappedRadius(group.radiusM)}`,
    )
    .join(';');
}

/** What of the site LiDAR shows: the pin's scan's edge, which the straight-down photo is cut to. */
function shownOf(data: SiteDataWire): string | null {
  const surround = data.areas[0]?.surround;
  return surround === undefined
    ? null
    : `${surround.west},${surround.south},${surround.cols},${surround.rows}`;
}

export function useSiteData(input: {
  readonly designId: string;
  readonly ready: boolean;
  readonly roofs: readonly Roof[] | null;
  /** The line-up in force: the person's, else the studio's own. */
  readonly lineUp: SiteLineUp | null;
  /** No change waits to be saved: the api reads the roofs as stored. */
  readonly saved: boolean;
  readonly reader: SiteRoofReader;
}): {
  read: Read<SiteDataWire>;
  reads: SiteReads | null;
  /** The reads were made at the roofs' shapes and the line-up as they stand now. */
  readsCurrent: boolean;
  /** The site data has answered: a straight-down photo that is none is none, no more on its way. */
  photoSettled: boolean;
  retry: () => void;
  shape: readonly RoofShape[];
} {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const roofs = input.roofs;
  const coverage = useMemo(() => (roofs === null ? null : coverageOf(roofs)), [roofs]);
  const query = useQuery({
    queryKey: [...queryKeys.studio.design(tenantId, input.designId), 'site-data', coverage],
    queryFn: ({ signal }) => repositories.studio.siteData(input.designId, signal),
    enabled: tenantId !== '' && input.ready && coverage !== null && input.saved,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
    placeholderData: keepPreviousData,
  });
  const data = query.data;
  // The straight-down photo is read from the scan the api kept, cut to its edge from the stored
  // roofs. A place asked for the first time, or whose scan grew old, has none kept until this answer: a
  // photo asked for beside it came back as none, and is asked for again. So is one whose scan came
  // back wider or narrower — a roof drawn past the last.
  const queryClient = useQueryClient();
  const shown = data === undefined ? null : shownOf(data);
  const shownBefore = useRef<string | null>(null);
  const [photoSettled, setPhotoSettled] = useState(false);
  const read = useRead(query);
  const answered = read.kind !== 'loading';
  useEffect(() => {
    if (shown !== null) {
      const photoKey = queryKeys.studio.skyPicture(tenantId, input.designId, true);
      if (shownBefore.current !== null && shownBefore.current !== shown) {
        void queryClient.invalidateQueries({ queryKey: photoKey });
      } else if (shownBefore.current === null) {
        const photo = queryClient.getQueryData<SkyPictureWire>(photoKey);
        if (photo?.kind !== 'picture') void queryClient.resetQueries({ queryKey: photoKey });
      }
      shownBefore.current = shown;
    }
    if (answered) setPhotoSettled(true);
  }, [shown, answered, queryClient, tenantId, input.designId]);
  const [reads, setReads] = useState<SiteReads | null>(null);
  // What the reads were made at — the shapes and the line-up — beside them: reads at an old line-up
  // stand until the new ones come, and are known for what they are.
  const [readAt, setReadAt] = useState<string | null>(null);
  // The roofs' shapes, the same object while no corner moves: a height laid in changes nothing here.
  const shapeKey = JSON.stringify((roofs ?? []).map(({ id, corners }) => ({ id, corners })));
  const shape = useMemo(() => JSON.parse(shapeKey) as RoofShape[], [shapeKey]);
  const lineUp = input.lineUp ?? undefined;
  const lineUpKey = JSON.stringify(lineUp ?? null);
  const { reader } = input;
  // biome-ignore lint/correctness/useExhaustiveDependencies: the reads follow the roofs' shapes and the line-up, by value
  useEffect(() => {
    if (data === undefined || data.source !== 'google_solar') {
      setReads(null);
      setReadAt(null);
      return;
    }
    let live = true;
    const known: readonly string[] = HEIGHT_DATA_QUALITIES;
    const quality = known.includes(data.quality ?? '') ? (data.quality as HeightDataQuality) : null;
    void reader({ areas: data.areas, buildings: data.buildings, roofs: shape, lineUp }).then(
      (read) => {
        if (!live) return;
        const stamp = { source: 'google_solar', quality, dataOn: data.dataOn } as const;
        setReads({ stamp, roofs: read, shape });
        setReadAt(`${shapeKey}|${lineUpKey}`);
      },
    );
    return () => {
      live = false;
    };
  }, [data, shapeKey, lineUpKey, reader]);
  const { refetch } = query;
  const readsCurrent = readAt === `${shapeKey}|${lineUpKey}`;
  return useMemo(
    () => ({ read, reads, readsCurrent, photoSettled, retry: () => void refetch(), shape }),
    [read, reads, readsCurrent, photoSettled, refetch, shape],
  );
}
