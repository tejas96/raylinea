'use client';
import type { SiteDataWire } from '@raylinea/contracts';
import {
  type AutomaticLineUp,
  type Coordinate,
  type HouseSun,
  heightsUnanswered,
  type Read,
  type StudioDocument,
  siteTimeZoneOf,
} from '@raylinea/domain';
import { useCallback, useContext, useLayoutEffect, useRef } from 'react';
import { SiteReaderContext } from './site-readers';
import { comeIn } from './use-house-camera';
import type { PanelGround } from './use-panel-design';

export interface HouseSunGround {
  /** `null` while the site is read. */
  readonly ground: PanelGround | null;
  readonly pin: Coordinate | null;
  readonly site: { readonly read: Read<SiteDataWire>; readonly automaticRead: AutomaticLineUp };
}

export interface HouseSunNow {
  /** `null` where the place has a day with next to no sun. */
  readonly sun: HouseSun | null;
  readonly place: Coordinate;
  readonly timeZone: string;
}

/**
 * The sun on the panels of a design as it is drawn, for its customer, and where that is. It throws where the site is not
 * all there, and where the sun could not be worked out: a version keeps its sun for good, and without its neighbours, or with them out of place, it would keep a
 * wrong one.
 */
export type ReadHouseSun = (drawn: StudioDocument) => Promise<HouseSunNow>;

/** What it is worked out from; `null` while some of it is on its way. */
function settledOf({ ground, pin, site }: HouseSunGround, drawn: StudioDocument) {
  const { read } = site;
  if (read.kind === 'failed' || (read.kind === 'ready' && heightsUnanswered(read.value.gaps))) {
    throw new Error('The heights of the site did not answer.');
  }
  if (ground === null || pin === null || read.kind !== 'ready') return null;
  // The scan lies where a person put it, or where the studio does once it has found the place.
  const placed = drawn.site?.lineUp !== undefined || site.automaticRead.kind !== 'pending';
  return placed ? { ground, pin, data: read.value } : null;
}

/** Worked out only when it is asked for, off the page's thread, on the ground that stands then. */
export function useHouseSun({ ground, pin, site }: HouseSunGround): ReadHouseSun {
  const { panels: reader } = useContext(SiteReaderContext);
  const now = useRef<HouseSunGround>({ ground, pin, site });
  useLayoutEffect(() => {
    now.current = { ground, pin, site };
  });
  return useCallback(
    async (drawn) => {
      const at = await comeIn(() => settledOf(now.current, drawn), 'The site is not all read.');
      const { rows = [], kinds = [] } = drawn.panels ?? {};
      const timeZone = siteTimeZoneOf(at.data.timeZone, at.pin.longitude);
      const read = await reader.houseSun({ ...at.ground, wish: 0, rows, kinds, timeZone });
      if (read === null) throw new Error('The sun on the panels was not worked out.');
      return { sun: read.sun, place: at.pin, timeZone };
    },
    [reader],
  );
}
