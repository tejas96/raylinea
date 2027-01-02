'use client';
import { type MarketRules, readAs, useMarketRules } from '@raylinea/data/react';
import { areaWords } from '@raylinea/i18n/react';
import { useMemo } from 'react';

const { useReader } = areaWords('market');

interface RegionChoice {
  readonly value: string;
  readonly label: string;
  /** Its name in Latin letters, when the label is not: it is found by both. */
  readonly about?: string;
}

const NONE: MarketRules['pack']['address']['regions'] = [];

/** The regions of the company's country by their names in the reader's language, in the order of the alphabet. */
export function useRegions(): {
  readonly options: readonly RegionChoice[];
  readonly nameOf: (code: string) => string;
} {
  const { language, marketWords } = useReader();
  const rules = readAs(useMarketRules(), ({ pack }) => pack);
  const pack = rules.kind === 'ready' ? rules.value : null;
  return useMemo(() => {
    const options = (pack?.address.regions ?? NONE).map(({ code, name }) => {
      const label: string = marketWords({ en: name }, `market.${pack?.market}.region.${code}`);
      return { value: code, label, ...(label === name ? {} : { about: name }) };
    });
    const names = new Map(options.map(({ value, label }) => [value, label]));
    return {
      options: options.sort((one, other) => one.label.localeCompare(other.label, language)),
      nameOf: (code) => names.get(code) ?? code,
    };
  }, [pack, marketWords, language]);
}
