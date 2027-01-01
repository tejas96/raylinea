'use client';
import type { RoofHouse, RoofPapersShown } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import { drawingFiguresOf, drawingWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { useFormat } from '@raylinea/ui';
import { useDeferredValue, useMemo } from 'react';

/** The buildings of the design in the reader's words and units, as far as they are worked out. */
export interface RoofHousesSeen {
  /** `null`: still worked out, or not to be. */
  readonly houses: readonly RoofHouse[] | null;
  readonly failed: boolean;
}

const NOT_YET: RoofHousesSeen = { houses: null, failed: false };

/** What stands on each building of the design; `wanted`: the page in sight has the certificates on it. */
export function useRoofHouses(
  shown: RoofPapersShown | null,
  units: MeasurementSystem,
  wanted: boolean,
): RoofHousesSeen {
  const { pack } = useFormat();
  const { t, locale } = useI18n();
  // A large design takes a while: the page stands open before its certificates do.
  const housesOf = useDeferredValue(wanted ? (shown?.houses ?? null) : null, null);
  return useMemo(() => {
    if (housesOf === null) return NOT_YET;
    try {
      const words = drawingWords(t, drawingFiguresOf(pack, locale, units));
      return { houses: housesOf(words), failed: false };
    } catch (error) {
      // One design that cannot be worked out never takes the studio down with it.
      console.error('What stands on the roofs could not be worked out', error);
      return { houses: null, failed: true };
    }
  }, [housesOf, pack, locale, units, t]);
}
