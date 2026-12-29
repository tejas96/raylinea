import type { EnergySet } from '../studio/hand-energy';

/**
 * What the market starts a design's year from: each loss that no part of the drawing tells, with the paper
 * it comes from. A person changes the four of `EnergySet`; the wiring takes the place of `unwired`, and a
 * panel's datasheet that of its first year and its yearly fall. `cableYear` and `limit` are how the losses of a
 * wiring are counted.
 */

export interface StartPercent {
  readonly percent: number;
  readonly source: string;
}

/** Losses that the wiring says once a design has one. */
export const WIRED_LOSSES = ['dc_cable', 'inverter', 'ac_cable'] as const;
export type WiredLoss = (typeof WIRED_LOSSES)[number];

/** What a year loses above the limit of an inverter of this size against its panels. */
export interface LimitStep {
  /** The inverter's kW for each kW of panels, once the losses before it are taken off those. */
  readonly kwEach: number;
  readonly percent: number;
}

export interface EnergyMarketFacts {
  /** Of what is left before each. */
  readonly start: Readonly<Record<EnergySet, StartPercent>>;
  /** Before there is wiring, and where it does not say: a cable's loss at full power, and what an inverter keeps. */
  readonly unwired: Readonly<Record<WiredLoss, StartPercent>>;
  /** How much less a panel makes each year than in the year before. */
  readonly yearlyFall: StartPercent;
  /** A cable's loss over a year, as a part of the one at full power, in percent: most hours are far from it. */
  readonly cableYear: StartPercent;
  readonly limit: {
    /** The year of 1 kWp, with no losses, that `steps` were read at: a sunnier place reaches the limit sooner. */
    readonly kwhPerKwp: number;
    /** The smallest inverter first. */
    readonly steps: readonly LimitStep[];
    readonly source: string;
  };
}

/** What panels still make in a later year, as a share of the first: each year `fallPercent` less than the one before. */
export const madeInYear = (fallPercent: number, year: number): number =>
  (1 - fallPercent / 100) ** (year - 1);

/** The values of the code, for a pack stored before them. */
export const ENERGY_FACTS_DEFAULT: EnergyMarketFacts = {
  start: {
    dust: {
      percent: 3,
      source:
        'CSTEP, PV reliability report (2018), table 4: Mumbai, panels cleaned every 15 days, 3.03 %. Every 7 days 1.46 %, every 30 days 6.01 %.',
    },
    mismatch: { percent: 2, source: 'NREL, PVWatts manual (2014), table 6: mismatch.' },
    first_year: {
      percent: 2,
      source:
        'PVsyst help, LID loss: 2 % where the datasheet says none. The first year of most PERC datasheets says the same.',
    },
    downtime: { percent: 3, source: 'NREL, PVWatts manual (2014), table 6: availability.' },
  },
  unwired: {
    dc_cable: {
      percent: 1.5,
      source: 'PVsyst help, wiring loss: 1.5 % at full power.',
    },
    inverter: {
      percent: 3,
      source: 'The least of the inverters in the catalog of the platform, 97.1 %, taken as 97 %.',
    },
    ac_cable: {
      percent: 1,
      source: 'Half of the most that the market allows at full power.',
    },
  },
  yearlyFall: {
    percent: 0.5,
    source: 'Jordan and Kurtz, NREL (2013): the middle one of nearly 2,000 measured rates.',
  },
  cableYear: {
    percent: 60,
    source: 'PVsyst help, wiring loss: usually about 60 % of the loss at full power.',
  },
  limit: {
    kwhPerKwp: 1712.5,
    steps: [
      { kwEach: 0.4, percent: 26.65 },
      { kwEach: 0.45, percent: 20.78 },
      { kwEach: 0.5, percent: 15.66 },
      { kwEach: 0.55, percent: 11.31 },
      { kwEach: 0.6, percent: 7.69 },
      { kwEach: 0.65, percent: 4.83 },
      { kwEach: 0.7, percent: 2.72 },
      { kwEach: 0.75, percent: 1.3 },
      { kwEach: 0.8, percent: 0.49 },
      { kwEach: 0.85, percent: 0.13 },
      { kwEach: 0.9, percent: 0.02 },
      { kwEach: 0.95, percent: 0 },
    ],
    source:
      'Our own count from the hours of the sun at 8 places in India, 2021 to 2023 (NASA POWER). Hours read a little less than minutes do.',
  },
};
