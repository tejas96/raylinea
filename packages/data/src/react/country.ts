'use client';
import type { Market, MarketChoice } from '@raylinea/contracts';
import {
  type CountryStart,
  companyPack,
  DATE_FORMS,
  type DateForm,
  type FormatPack,
  inDateForm,
  type MarketPack,
  startRulesOf,
  zoneName,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { marketReads } from '../cache/keys';
import { useRepositories } from './context';
import { useRead } from './first-read';
import { PACK_STALE_MS, regionsSpoken, useLikelyMarket, useZoneHere } from './market';
import { keptUnder, readOf } from './read';

/** A country that a company can work in: by a pack of its own, or by the general rules. */
export interface Country {
  /** ISO 3166-1. */
  readonly code: string;
  /** Its own market, or the general one. */
  readonly market: Market;
}

export interface Countries {
  /** The ones with a pack of their own, and behind them all others. */
  readonly all: readonly Country[];
  /** Where the visitor most likely is: a start for a choice, never the choice itself. */
  readonly here: Country | null;
  /** What a company there starts with; `null` while the lists are on their way. */
  readonly startIn: (code: string) => MarketChoice | null;
  /** What the general rules let a company choose from. */
  readonly currencies: readonly string[];
  /** How a company that chose so would write; `null` where its country has a pack of its own. */
  readonly formatsOf: (choice: MarketChoice) => FormatPack | null;
}

export interface DateFormOption {
  readonly form: DateForm;
  readonly formats: FormatPack;
}

const NO_COUNTRIES: readonly CountryStart[] = [];

/** All its countries weigh more than a page, so the first answer of the server leaves them out. */
function useGeneralPack(general: Market | undefined): MarketPack | null {
  const { market } = useRepositories();
  const marketCode = general?.marketCode ?? '';
  const query = useRead({
    ...keptUnder(marketReads.marketPack(marketCode), (signal) =>
      market.currentPack({ marketCode }, signal),
    ),
    enabled: general !== undefined,
    inFirstPage: false,
    staleTime: PACK_STALE_MS,
  });
  const read = readOf(query);
  return read.kind === 'ready' ? read.value : null;
}

/** By its clock, else by its language. An older device has other names for some zones. */
function codeHere(starts: readonly CountryStart[], zone: string): string | undefined {
  const byClock =
    starts.find(({ timeZones }) => timeZones.includes(zone)) ??
    starts.find(({ timeZones }) => timeZones.some((each) => zoneName(each) === zone));
  if (byClock !== undefined) return byClock.code;
  const regions = regionsSpoken();
  return starts.find(({ code }) => regions.includes(code))?.code;
}

/** Every country of the world that a company can be opened in, and how it starts there. */
export function useCountries(): Countries {
  const { markets, here: hereByPack } = useLikelyMarket();
  const general = markets.find(({ isGeneral }) => isGeneral);
  const pack = useGeneralPack(general);
  const starts = pack?.countries.countries ?? NO_COUNTRIES;
  const zone = useZoneHere();
  const all = useMemo(() => {
    const own = markets
      .filter(({ isGeneral }) => !isGeneral)
      .map((market) => ({ code: market.marketCode, market }));
    if (general === undefined) return own;
    return [...own, ...starts.map(({ code }) => ({ code, market: general }))];
  }, [markets, general, starts]);
  const here = useMemo(() => {
    const byRules = zone === null ? undefined : codeHere(starts, zone);
    const code = hereByPack?.marketCode ?? byRules;
    return all.find((country) => country.code === code) ?? null;
  }, [all, hereByPack, starts, zone]);
  return {
    all,
    here,
    startIn: (code) => {
      const country = all.find((each) => each.code === code);
      if (country === undefined) return null;
      const { marketCode, isGeneral } = country.market;
      if (!isGeneral) return { marketCode };
      const own = pack === null ? null : startRulesOf(pack, code);
      const start = starts.find((each) => each.code === code);
      if (own === null || start === undefined) return null;
      return { marketCode, own, measurementSystem: start.measurementSystem };
    },
    currencies: Object.keys(pack?.countries.currencies ?? {}),
    formatsOf: ({ own }) =>
      pack === null || own === undefined ? null : companyPack(pack, own).formats,
  };
}

/** The forms of a date to choose from, each with a pack that writes so. */
export function useDateForms(formats: FormatPack): readonly DateFormOption[] {
  return useMemo(
    () => DATE_FORMS.map((form) => ({ form, formats: inDateForm(formats, form) })),
    [formats],
  );
}
