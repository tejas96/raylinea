import type { BoxId } from '@raylinea/domain';
import type { InverterNamed, StringChip } from './wiring-parts-shown';

/** The questions of the Wiring step as a card shows them (`T-M05-006`): each says all it changes before its yes. */

export interface RemoveView {
  readonly box: BoxId;
  readonly nth: number;
  readonly panels: number;
  /** How many panels each of the others would then have; `null`: they cannot take them. */
  readonly after: readonly [number, number] | null;
  readonly others: number;
  /** A cable that a person bent goes with it. */
  readonly bent: boolean;
  /** One bigger inverter that takes all, where the others cannot. */
  readonly bigger: (InverterNamed & { readonly key: string }) | null;
  readonly working: boolean;
  /** Whether the others can take them could not be worked out. */
  readonly failed: boolean;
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
  readonly working: boolean;
  /** Whether one inverter more gives it that could not be worked out. */
  readonly failed: boolean;
}

/** Panels on no string, and the ways to put them to work. */
export interface FreeView {
  readonly panels: number;
  readonly all: number;
  /** The nearest string that takes them; `moreM` the cable that adds, `null` where that is little or not known. */
  readonly join: (StringChip & { readonly moreM: number | null }) | null;
  /** What *Take it away* leaves. */
  readonly stay: number;
  readonly stayKw: number;
  readonly count: number;
  readonly one: 'more' | null;
  readonly bigger: (InverterNamed & { readonly key: string; readonly count: number }) | null;
  readonly working: boolean;
  /** What its first way costs could not be worked out: the cable of *Join it*, else one inverter more. */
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
