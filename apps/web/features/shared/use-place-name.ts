'use client';
import { useReader } from '@raylinea/i18n/react';
import { useCallback } from 'react';
import { useRegions } from './use-regions';

/** Where an address is, as the edge tells it: `US-TX` is "Texas, United States". */
export function usePlaceName(): (place: string) => string {
  const { language, market } = useReader();
  const { nameOf } = useRegions();
  return useCallback(
    (place: string) => {
      const [country = '', region] = place.split('-');
      const named = new Intl.DisplayNames(language, { type: 'region' }).of(country) ?? country;
      // Only the company's own country brings the names of its regions.
      const isHere = region !== undefined && market?.id === country;
      return isHere ? `${nameOf(region)}, ${named}` : named;
    },
    [language, market, nameOf],
  );
}
