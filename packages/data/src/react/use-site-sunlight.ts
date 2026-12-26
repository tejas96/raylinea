'use client';
import type { SiteDataWire } from '@raylinea/contracts';
import type {
  Coordinate,
  Roof,
  RoofScene,
  RoofSunlight,
  SiteLineUp,
  SkylineAngles,
} from '@raylinea/domain';
import { SUN_YEAR } from '@raylinea/domain';
import type { RoofCut } from '@raylinea/domain/studio-kernel';
import { useEffect, useState } from 'react';

/** The drawn roofs as the shade model reads them: each at its place where the map is lined up. */
export interface SunRoofs {
  /** The design's roofs in its order, at their Straight-down places. */
  readonly roofs: readonly Pick<Roof, 'id' | 'corners'>[];
  /** Their 3D model there: solids, sloped faces and each roof's levels. */
  readonly scene: Pick<RoofScene, 'prisms' | 'faces' | 'levels'>;
  readonly lineUp: SiteLineUp;
  /** Where the things cut the scan's shade: a found thing turned to cast none. */
  readonly cuts?: readonly RoofCut[];
}

/** Each roof's sunlight worked out off the page's thread where the host has a worker. */
export type SiteSunlightReader = (
  input: SunRoofs & {
    readonly areas: SiteDataWire['areas'];
    readonly buildings: SiteDataWire['buildings'];
    readonly far: SkylineAngles | null;
    /** PVGIS's share of the sky's light at the place; absent, the model assumes 20 %. */
    readonly skyShare: number | undefined;
    readonly place: Coordinate;
    readonly year: number;
  },
) => Promise<Record<string, RoofSunlight>>;

/**
 * Sunlight on the roofs while the height view shows it: asked
 * again when the roofs, their heights or the line-up change; an answer to an older ask is dropped.
 * `null` until it comes.
 */
export function useSiteSunlight(input: {
  readonly on: boolean;
  readonly data: SiteDataWire | null;
  /** The drawn roofs as the model reads them; `null` with no design. One object per design. */
  readonly drawn: SunRoofs | null;
  readonly pin: Coordinate | null;
  readonly reader: SiteSunlightReader;
}): Record<string, RoofSunlight> | null {
  const [sunlight, setSunlight] = useState<Record<string, RoofSunlight> | null>(null);
  const { on, data, drawn, pin, reader } = input;
  useEffect(() => {
    if (!on || data === null || pin === null || drawn === null) return;
    let live = true;
    void reader({
      ...drawn,
      areas: data.areas,
      buildings: data.buildings,
      far: data.farHorizon,
      skyShare: data.skyShare,
      place: pin,
      year: SUN_YEAR,
    }).then((answer) => {
      if (live) setSunlight(answer);
    });
    return () => {
      live = false;
    };
  }, [on, data, drawn, pin, reader]);
  return on ? sunlight : null;
}
