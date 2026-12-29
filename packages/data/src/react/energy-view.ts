import type { EnergySet, EnergyShown, Read, SetLoss, YearlyFall } from '@raylinea/domain';

/** The energy window of the Result step: a design's year, its months, and where the sun's energy goes. */

/** What the panels give in a year, or why that is not said: never a zero for a figure that is not known. */
export type YearSaid =
  /** `coming`: a change since is still worked out. */
  | { readonly kind: 'known'; readonly kwh: number; readonly coming: boolean }
  | { readonly kind: 'coming' }
  /** No source knows the sun of this place. */
  | { readonly kind: 'unknown' }
  | { readonly kind: 'offline' }
  | { readonly kind: 'failed'; readonly retry: () => void };

/** What a person does to a loss: a slide is held until it is kept, a typed number is kept at once. */
export interface LossMoves {
  /** `was`: how it stood as the finger came; a slide that ends there changes nothing. */
  readonly slide: (name: EnergySet, percent: number, was: number) => void;
  readonly keep: () => void;
  readonly letGo: () => void;
  readonly set: (name: EnergySet, percent: number) => void;
  /** Back to the panel's datasheet, or to the start value. */
  readonly reset: (name: EnergySet) => void;
}

/** What the company gives every new design, against this design's own losses. */
export interface EnergyEvery {
  /** The same ones, others that a person set before, or none: the usual values. */
  readonly stands: 'these' | 'others' | 'none';
  /** The last change of it is not saved. */
  readonly failed: boolean;
  /** This design's for every new one, or none. */
  readonly set: (on: boolean) => void;
  readonly again: () => void;
}

/** The loss a person has open. */
export interface LossOpen {
  readonly name: EnergySet;
  readonly percent: number;
  readonly from: SetLoss['from'];
  /** The slider's end and its step. */
  readonly slide: { readonly most: number; readonly step: number };
  /** What it goes back to; `null` where no person changed it. */
  readonly unset: number | null;
}

export interface EnergyFigures extends EnergyShown {
  /** `null`: the place's own year is not known month by month. */
  readonly months: {
    readonly kwh: readonly number[];
    /** The round numbers its lines stand at. */
    readonly lines: readonly number[];
  } | null;
  /** The last year that a design is counted for, and how much less the panels give each year; `null`: the market says none. */
  readonly last: {
    readonly year: number;
    readonly kwh: number;
    readonly fallPercent: number;
    readonly from: YearlyFall['from'];
  } | null;
}

export interface EnergyWindow {
  readonly year: YearSaid;
  /** `null` while the year is not known, and where the server told no year before its losses. */
  readonly shown: EnergyFigures | null;
  /** The kW of the inverters; `null` before there is wiring, or where one does not say it. */
  readonly inverterKw: number | null;
  readonly open: LossOpen | null;
  /** `null`: a person who may only look. */
  readonly moves: (LossMoves & { readonly openLoss: (name: EnergySet | null) => void }) | null;
  /** `null`: nothing to say, as neither this design nor the company has losses of its own; or a person who may only look. */
  readonly every: Read<EnergyEvery> | null;
}
