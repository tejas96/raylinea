'use client';
import { type RoofSunlight, sunFigureOf, sunlightKeyOf } from '@raylinea/domain';
import { useMemo } from 'react';
import { shareOf } from './lidar-screen-of';
import type { StreetSunlight, SunlightKeyShown } from './street-sunlight-view';

/**
 * The key, once every roof cell and every drawn roof's own sunlight is in: it and the colours never
 * move while they come, and no drawn roof's figure lies under its low end.
 */
export function useSunlightKey({
  on,
  street,
  sunlight,
  yieldPerKwp,
}: {
  readonly on: boolean;
  readonly street: StreetSunlight | null;
  readonly sunlight: Readonly<Record<string, RoofSunlight>> | null;
  readonly yieldPerKwp: number | null;
}): SunlightKeyShown {
  const complete = street !== null && street.rowsDone >= street.box.rows && sunlight !== null;
  const sunlightKey = useMemo(() => {
    if (street === null || sunlight === null) return null;
    const roofs = Object.values(sunlight).flatMap((roof) => shareOf(roof) ?? []);
    return sunlightKeyOf(street.shares, complete, roofs);
  }, [street, sunlight, complete]);
  const sunlightEnds = useMemo(
    () =>
      sunlightKey === null
        ? null
        : {
            low: sunFigureOf(sunlightKey.low, yieldPerKwp),
            high: sunFigureOf(sunlightKey.high, yieldPerKwp),
          },
    [sunlightKey, yieldPerKwp],
  );
  return { sunlightKey, sunlightEnds, sunlightComing: on && !complete };
}
