'use client';
import type { SiteDataWire } from '@raylinea/contracts';
import {
  type CalendarDay,
  type Coordinate,
  type Read,
  type RoofDayShade,
  type SiteFitSaid,
  type StudioDocument,
  type SunShadeFar,
  type SunShadeShown,
  sunChartRoofOf,
  sunShadeShownOf,
} from '@raylinea/domain';
import { useMemo, useState } from 'react';

const NO_ROOFS: StudioDocument['roofs'] = [];

/**
 * The time strip's shade line (board frames 3, 8 and 9): which roof it is read for — the roof whose
 * sheet was opened last while it still stands, else the first (P1) — and that roof's shade on the
 * day picked, read over the whole roof by the one shade model the chart reads (P2). The same object while the day, the roof
 * and the site stay, so a slide or a play leaves the line as it is.
 */
export function useSunShade(input: {
  readonly document: StudioDocument | null;
  readonly roofSheet: { readonly roof: number } | null;
  readonly site: {
    readonly read: Read<SiteDataWire>;
    readonly sunShadeOf: (roof: number, on: CalendarDay) => RoofDayShade | null;
    readonly fitOf: (roof: number, metres: number) => SiteFitSaid | null;
  };
  /** Each roof's height as it stands. */
  readonly heights: readonly { readonly metres: number }[];
  readonly pin: Coordinate | null;
  /** The day picked; `null` while the strip is closed: nothing is worked for a strip not shown. */
  readonly date: CalendarDay | null;
}): {
  readonly sunChartRoof: number;
  readonly sunShade: SunShadeShown;
  readonly sunShadeFar: SunShadeFar | null;
} {
  const { roofSheet, pin, date } = input;
  const roofs = input.document?.roofs ?? NO_ROOFS;
  const openId = roofSheet === null ? null : (roofs[roofSheet.roof]?.id ?? null);
  // The roof opened last, carried from render to render as state, by its id: a delete or an Undo
  // of that roof finds no such id and the line is the first roof's again.
  const [lastId, setLastId] = useState<string | null>(null);
  if (openId !== null && openId !== lastId) setLastId(openId);
  const sunChartRoof = sunChartRoofOf(roofs, openId ?? lastId);
  const { read, sunShadeOf, fitOf } = input.site;
  // The map far above or below that roof as it stands (D3): its shade is in doubt, and said so.
  const standsM = input.heights[sunChartRoof]?.metres;
  const sunShadeFar = useMemo(() => {
    const fit = standsM === undefined ? null : fitOf(sunChartRoof, standsM);
    return fit === null || fit.off || fit.line === 'unclear'
      ? null
      : { roof: sunChartRoof, line: fit.line, mapM: fit.mapM, byM: fit.byM };
  }, [fitOf, sunChartRoof, standsM]);
  const heightFar = sunShadeFar?.line ?? null;
  const sunShade = useMemo(() => {
    const shade = date === null || pin === null ? null : sunShadeOf(sunChartRoof, date);
    // A site with no data answered: it is `ready` with nothing to work the shade from.
    const stands = read.kind === 'failed' || read.kind === 'loading' ? read.kind : 'ready';
    return sunShadeShownOf(stands, shade, heightFar);
  }, [read, sunShadeOf, sunChartRoof, pin, date, heightFar]);
  return { sunChartRoof, sunShade, sunShadeFar };
}
