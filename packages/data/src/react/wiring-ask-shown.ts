import type { BoxId } from '@raylinea/domain';
import type { InverterNamed } from './wiring-inverter-name';
import type { PartsOffered, StringChip } from './wiring-parts-shown';

/** The questions of the Wiring step as a card shows them: each says all it changes before its yes. */

/** The batteries that go with their inverters: how many; only one alone says what it holds. */
export type BatteriesGo =
  | { readonly count: 1; readonly kwh: number | null }
  | { readonly count: number; readonly kwh: null };

export interface RemoveView {
  readonly box: BoxId;
  readonly nth: number;
  readonly panels: number;
  /** How many panels each of the others would then have; `null`: they cannot take them. */
  readonly after: readonly [number, number] | null;
  readonly others: number;
  /** A cable that a person bent goes with it. */
  readonly bent: boolean;
  /** So does the battery on it. */
  readonly battery: BatteriesGo;
  /** One bigger inverter that takes all, where the others cannot. */
  readonly bigger: (InverterNamed & { readonly key: string }) | null;
  readonly working: boolean;
  /** Whether the others can take them could not be worked out. */
  readonly failed: boolean;
}

/** A new share of the roof takes what a person made themself: they say first what stays. */
export interface RenewView {
  /** The strings they made or changed. */
  readonly strings: readonly StringChip[];
  /** Those of them that may stay; none where all is made new. */
  readonly stay: readonly StringChip[];
  /** Why the others do not: they do not work as they are, or their inverter goes. */
  readonly lost: 'red' | 'box';
  /** The batteries that go with their inverters: where those strings stay, and where all is made new. */
  readonly batteries: { readonly keep: BatteriesGo; readonly all: BatteriesGo };
}

/** A string that some of its panels pull down, for shade falls on them. */
export interface ShadeView {
  readonly string: StringChip;
  /** So many of its panels stand in shade for much of the day. */
  readonly panels: number;
  /** What the string makes less for it. */
  readonly lessPercent: number;
  /** A free input of its inverter, from 1, that it could have for itself; `null` with none. */
  readonly own: number | null;
  /** So many inverters give it an input of its own; `null`: it has one or could have one, none would,
   * or nobody knows yet. */
  readonly more: { readonly count: number; readonly kw: number | null } | null;
  /** A small part under each panel in shade; `null`: none of the catalog fits there. */
  readonly parts: PartsOffered | null;
  readonly working: boolean;
  /** The catalog, or whether one inverter more gives it an input, could not be read. */
  readonly failed: boolean;
}

/** Each panel must shut off on the roof here, and none does (`shutOff`, the market's own). */
export interface ShutOffView {
  readonly parts: PartsOffered | null;
  /** So many parts of another model stand there now, and go for these. */
  readonly swaps: number;
  /** A small inverter that takes every panel, by its key: each shuts its own panel off. */
  readonly small: string | null;
  readonly working: boolean;
  /** The catalog, or what of it fits here, could not be read. */
  readonly failed: boolean;
}

/** Panels on no string, and the ways to put them to work. */
export interface FreeView {
  readonly panels: number;
  readonly all: number;
  /** The nearest string that takes them; `moreM` the cable that adds, `null` where that is little or not known. */
  readonly join: (StringChip & { readonly moreM: number | null }) | null;
  /** An inverter that stands with no string, and how many of them go on it. */
  readonly empty: { readonly nth: number; readonly panels: number } | null;
  /** What *Take it away* leaves. */
  readonly stay: number;
  readonly stayKw: number;
  readonly count: number;
  readonly one: 'more' | null;
  readonly bigger: (InverterNamed & { readonly key: string; readonly count: number }) | null;
  /** A small inverter that works with every one of them, by its key. */
  readonly small: string | null;
  readonly working: boolean;
  /** The cable of *Join it* could not be worked out, or, where nothing that stands takes them all, one inverter more. */
  readonly failed: boolean;
}

/** The meter has one phase, and the roof is too big for that. */
export interface PhasesView {
  readonly mostKw: number;
  readonly panels: number;
  /** Panels that stay on a meter of one phase; `null`: none can. */
  readonly stay: number | null;
  /** The offer leaves some panels off already: these come off beside them. */
  readonly more: boolean;
}

/** More than the bill allows. */
export interface LoadView {
  readonly loadKw: number;
  readonly kw: number;
  /** What a person asks the power company for: whole kW, never less than what stands. */
  readonly askKw: number;
  readonly panels: number;
  readonly stay: number | null;
  readonly more: boolean;
}
