'use client';
import type { SiteDataWire } from '@raylinea/contracts';
import type {
  CalendarDay,
  Coordinate,
  Roof,
  RoofDayShade,
  RoofFacts,
  SiteLineUp,
  SkylineAngles,
  StudioDocument,
  SunChart,
} from '@raylinea/domain';
import type { SiteGrids, SunBlockers } from '@raylinea/domain/studio-kernel';
import { useCallback, useMemo } from 'react';
import { blockersAt, roofShadeFor, roofSkylinesFor, sunChartFor, sunRoofsAt } from './site-surface';
import type { SunRoofs } from './use-site-sunlight';

/**
 * What the sun's views read of the site's shade model: the drawn roofs as
 * the model reads them, each roof's sun chart, and each roof's shade on a day — every one worked
 * only once it is asked, then kept while the design, the line-up and the data stay.
 */
export function useSiteSunReads(input: {
  readonly document: StudioDocument | null;
  /** Each roof at its Straight-down place, where the map is lined up. */
  readonly straightRoofs: readonly Roof[] | null;
  readonly facts: RoofFacts;
  readonly lineUp: SiteLineUp | null;
  readonly grids: SiteGrids | null;
  readonly data: SiteDataWire | null;
  /** The site's pin: the sun's place. */
  readonly pin: Coordinate | null;
}) {
  const { document, straightRoofs, facts, lineUp, grids, data, pin } = input;
  const latitude = pin?.latitude ?? 0;
  const sunRoofsOf = useMemo(() => {
    let made: SunRoofs | null | undefined;
    return (): SunRoofs | null => {
      if (made === undefined) {
        made = sunRoofsAt(document, straightRoofs, facts, latitude, lineUp, grids);
      }
      return made;
    };
  }, [document, straightRoofs, facts, latitude, lineUp, grids]);
  // The site's shade model, built once for the data and the roofs it was asked of.
  const blockersOf = useMemo(() => {
    let made: SunBlockers | null | undefined;
    return (): SunBlockers | null => {
      if (made === undefined) made = blockersAt(data, grids, sunRoofsOf());
      return made;
    };
  }, [sunRoofsOf, data, grids]);
  // Each roof's chart, what each of its eyes sees, and its shade on a day are worked once for the
  // model and the place asked: a chart drawn again as the sun moves reads them, never works them.
  // biome-ignore lint/correctness/useExhaustiveDependencies: new maps each time the model or the place changes
  const worked = useMemo(
    () => ({
      charts: new Map<number, SunChart | null>(),
      skylines: new Map<number, readonly SkylineAngles[]>(),
      shades: new Map<string, RoofDayShade | null>(),
    }),
    [blockersOf, pin],
  );
  const chartOf = useCallback(
    (roof: number) => {
      const corners = straightRoofs?.[roof]?.corners;
      if (corners === undefined || data === null || pin === null) return null;
      if (!worked.charts.has(roof)) {
        const blockers = blockersOf();
        worked.charts.set(
          roof,
          blockers === null ? null : sunChartFor(blockers, roof, corners, data, pin),
        );
      }
      return worked.charts.get(roof) ?? null;
    },
    [worked, blockersOf, straightRoofs, data, pin],
  );
  const shadeOf = useCallback(
    (roof: number, on: CalendarDay): RoofDayShade | null => {
      const corners = straightRoofs?.[roof]?.corners;
      if (corners === undefined || data === null || pin === null) return null;
      if (!worked.skylines.has(roof)) {
        const blockers = blockersOf();
        worked.skylines.set(
          roof,
          blockers === null ? [] : roofSkylinesFor(blockers, roof, corners),
        );
      }
      const key = `${roof}:${on.year}-${on.month}-${on.day}`;
      if (!worked.shades.has(key)) {
        const skylines = worked.skylines.get(roof) ?? [];
        worked.shades.set(
          key,
          skylines.length === 0 ? null : roofShadeFor(skylines, data, pin, on),
        );
      }
      return worked.shades.get(key) ?? null;
    },
    [worked, blockersOf, straightRoofs, data, pin],
  );
  return { sunRoofsOf, chartOf, shadeOf };
}
