'use client';
import type { WayRead } from '@raylinea/contracts';
import { PLANT_STATES, WAY_PARTS, WAY_SAID, type WayPart, type WaySaidKey } from '@raylinea/domain';
import type { WayFact, WayLineProps } from '@raylinea/ui';
import { useCallback } from 'react';
import { useMoment } from '../use-moment';
import { useT } from './words';

/**
 * **The line of a sale, in words.** What a part says under its name comes from the api as a key and a day
 * (`WAY_SAID`): a later part adds its key there and its sentence here.
 */
export function useWayFacts(): (
  way: WayRead,
) => Pick<WayLineProps, 'at' | 'plant' | 'isLost' | 'facts'> {
  const t = useT();
  const { dayOf } = useMoment();
  return useCallback(
    (way: WayRead) => {
      const sayOf = (key: WaySaidKey, day: string) => {
        const said: Readonly<Record<WaySaidKey, () => string>> = {
          since: () => t('waySaid.since', { day }),
          wonOn: () => t('waySaid.wonOn', { day }),
          lostOn: () => t('waySaid.lostOn', { day }),
        };
        return said[key]();
      };
      const facts = WAY_PARTS.flatMap((part): [WayPart, WayFact][] => {
        const read = way.parts[part];
        const key = WAY_SAID.find((each) => each === read?.said?.key);
        if (read === undefined || key === undefined) return [];
        const day = read.said?.day == null ? '' : dayOf(read.said.day, 'inText');
        return [[part, { said: sayOf(key, day), isLate: read.isLate }]];
      });
      return {
        at: WAY_PARTS.find((part) => part === way.at) ?? 'lead',
        plant: PLANT_STATES.find((each) => each === way.plant) ?? 'ahead',
        isLost: way.isLost,
        facts: Object.fromEntries(facts),
      };
    },
    [t, dayOf],
  );
}
