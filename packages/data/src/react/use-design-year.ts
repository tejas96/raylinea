'use client';
import {
  type EnergyHand,
  type EnergyMarketFacts,
  kwhPerKwpOf,
  type PanelFacts,
  type StudioDocument,
  type StudioWiring,
  type YearCables,
  type YearFeed,
  type YearLosses,
  type YearlyFall,
  yearCablesOf,
  yearFeedsOf,
  yearLossesOf,
  yearlyFallOf,
} from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { PanelSuns } from './use-panel-suns';
import type { SunYieldRead } from './use-sun-yield';
import type { WiringWorks } from './use-wiring-works';

/** What the wiring of a design says of its year. */
export interface YearWired {
  readonly feeds: readonly YearFeed[];
  /** `null` before there is wiring, before its cables are first worked out, and where they could not be. */
  readonly cables: YearCables | null;
  /** The cables of the wiring that stands are still worked out, or no step has them worked out now. */
  readonly coming: boolean;
}
const NOT_WIRED: YearWired = { feeds: [], cables: null, coming: false };

/** `null` while the wiring on the screen is not the design's own. */
export function useYearWired(
  works: WiringWorks | null,
  {
    wired,
    offering,
    held,
  }: {
    readonly wired: boolean;
    readonly offering: boolean;
    /** The one a finger still changes. */
    readonly held: StudioWiring | null;
  },
): YearWired | null {
  return useMemo(() => {
    if (!wired) return NOT_WIRED;
    if (works === null || offering || held !== null) return null;
    const { document, read, cables, worked, coming, failed } = works;
    return {
      feeds: yearFeedsOf(document, read),
      cables:
        cables === null || worked === null ? null : yearCablesOf(document, read, cables, worked),
      coming: !failed && (coming || worked === null),
    };
  }, [works, wired, offering, held]);
}

/** What the wiring said last: a loss of its cables stands while it is worked out again. */
export function useWiredKept(): readonly [YearWired, (next: YearWired | null) => void] {
  const [kept, setKept] = useState({ of: NOT_WIRED, value: NOT_WIRED });
  const keep = (next: YearWired | null) => {
    if (next === null || next === kept.of) return;
    const cables = next.cables ?? (next.coming ? kept.value.cables : null);
    setKept({ of: next, value: { ...next, cables } });
  };
  return [kept.value, keep];
}

/** The year of a kilowatt in this design: that of the place, less what the design loses. */
export interface DesignYearRead extends SunYieldRead {
  /** `null` where the place's year is not known, or its server said none before losses. */
  readonly losses: YearLosses | null;
  /** A loss of the wiring is still worked out: the kWh may change a little. */
  readonly losing: boolean;
  /** The kW of the inverters; `null` where the wiring has none, or one of them does not say it. */
  readonly inverterKw: number | null;
  /** How much less the panels give each year than in the year before. */
  readonly fall: YearlyFall;
  /** What 1 kWp of a panel of this kind gives in the best sun of the place; `null` where that is not known. */
  readonly perKwpOf: (panel: PanelFacts) => number | null;
}

function inverterKwOf(feeds: readonly YearFeed[]): number | null {
  let kw = 0;
  for (const { acKw } of feeds) {
    if (acKw === null) return null;
    kw += acKw;
  }
  return kw === 0 ? null : kw;
}

export function useDesignYear(input: {
  readonly sun: SunYieldRead;
  readonly document: StudioDocument | null;
  readonly hand: EnergyHand | undefined;
  readonly facts: EnergyMarketFacts;
  readonly suns: PanelSuns;
  readonly wired: YearWired;
}): DesignYearRead {
  const { sun, document, hand, facts, suns, wired } = input;
  const panels = document?.panels;
  const bare = sun.value?.bare ?? null;
  const { byRow } = suns;
  const { feeds, cables } = wired;
  const losses = useMemo(
    () =>
      bare === null
        ? null
        : yearLossesOf({
            ...{ rows: panels?.rows ?? [], kinds: panels?.kinds ?? [], bare, facts, hand },
            ...{ sunOf: (row) => byRow?.get(row), feeds, cables },
          }),
    [bare, panels, facts, hand, byRow, feeds, cables],
  );
  const fall = useMemo(
    () => yearlyFallOf({ rows: panels?.rows ?? [], kinds: panels?.kinds ?? [], facts }),
    [panels, facts],
  );
  return useMemo((): DesignYearRead => {
    const { value } = sun;
    const own = value && losses ? { ...value, kwhPerKwp: losses.kwhPerKwp } : value;
    return {
      ...{ ...sun, value: own, losses, losing: wired.coming },
      ...{ inverterKw: inverterKwOf(feeds), fall },
      perKwpOf: (panel) =>
        losses === null ? (own?.kwhPerKwp ?? null) : kwhPerKwpOf(losses, panel, facts),
    };
  }, [sun, losses, wired.coming, feeds, fall, facts]);
}
