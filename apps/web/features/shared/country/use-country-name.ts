'use client';
import { type Country, useMarketRules } from '@raylinea/data/react';
import { areaWords } from '@raylinea/i18n/react';
import { useCallback, useMemo } from 'react';
import { useMarketName } from '../use-market-name';

const { useReader } = areaWords('market');

/** The names of countries and currencies as the reader's own device says them. */
export function useWorldNames() {
  const { language } = useReader();
  return useMemo(() => {
    const regions = new Intl.DisplayNames(language, { type: 'region' });
    const currencies = new Intl.DisplayNames(language, { type: 'currency' });
    return {
      country: (code: string) => regions.of(code) ?? code,
      currency: (code: string) => `${currencies.of(code) ?? code} (${code})`,
    };
  }, [language]);
}

/** Of a country with a pack of its own the word that we have for it, and of any other the device's. */
export function useCountryName(): (country: Country) => string {
  const marketName = useMarketName();
  const names = useWorldNames();
  return useCallback(
    ({ code, market }) => (market.isGeneral ? names.country(code) : marketName(market)),
    [marketName, names],
  );
}

/** The country that the company works in: the one that it named itself, or the one of its market. */
export function useCompanyCountry(countryCode: string | null): string {
  const { marketWords } = useReader();
  const names = useWorldNames();
  const rules = useMarketRules();
  if (countryCode !== null) return names.country(countryCode);
  if (rules.kind !== 'ready') return '';
  const { market, formats } = rules.value.pack;
  return marketWords(formats.name, `market.${market}.name`);
}
