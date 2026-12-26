import type { DesignDetail } from '@raylinea/contracts';
import { useCallback, useState } from 'react';

/** What the server reads a site's sun and weather by: its pin, and the state and district of the code's facts. */
export type SiteStands = Pick<DesignDetail['site'], 'pin' | 'area'>;

/** The site as part of a read's key: a pin moved or a district set asks anew. */
export const siteStandsKey = (site: SiteStands | null) =>
  [
    site?.pin?.latitude ?? null,
    site?.pin?.longitude ?? null,
    site?.area?.area ?? null,
    site?.area?.district ?? null,
  ] as const;

/** How often a site's read was asked again: counted for one site, so another one starts at none. */
export function useSiteAsks(
  site: SiteStands | null,
): readonly [number, (next: (n: number) => number) => void] {
  const place = siteStandsKey(site).join('|');
  const [asked, setAsked] = useState({ place, n: 0 });
  const setAsks = useCallback(
    (next: (n: number) => number) =>
      setAsked((now) => ({ place, n: next(now.place === place ? now.n : 0) })),
    [place],
  );
  return [asked.place === place ? asked.n : 0, setAsks];
}
