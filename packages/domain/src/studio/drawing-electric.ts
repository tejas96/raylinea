import type { BomBreaker } from './bom';
import type { CompanyCase, EarthPart } from './cables';
import type { LeakGuard, SurgeAsked } from './device-sheets';
import type { CablePick } from './wiring-cable-size';
import type { SwitchPart } from './wiring-guards';
import type { CableName } from './wiring-ids';
import type { CableState } from './wiring-protect-grid';
import type { Earthed } from './wiring-shapes';

/** What the electrical drawings name, each by its facts: the parts on the ways of the power, and the cables. */

export type LinePart =
  | { readonly is: 'dc_surge'; readonly surge: SurgeAsked; readonly volts: number | null }
  | {
      readonly is: 'combiner';
      readonly strings: number;
      readonly switchA: number | null;
      readonly surge: SurgeAsked;
    }
  /** `null`: a string on it needs more than any of the list. */
  | { readonly is: 'fuse'; readonly amps: number | null }
  /** Each string has its own poles of it. */
  | {
      readonly is: 'dc_isolator' | 'door_isolator';
      readonly volts: number | null;
      readonly amps: number | null;
    }
  | { readonly is: 'optimiser'; readonly name: string; readonly watt: number | null }
  | { readonly is: 'small'; readonly name: string; readonly watt: number | null }
  | {
      readonly is: 'battery';
      readonly name: string;
      readonly kwh: number | null;
      readonly kw: number | null;
    }
  | { readonly is: 'battery_fuse'; readonly amps: number | null }
  | {
      readonly is: 'inverter';
      readonly name: string;
      readonly kw: number | null;
      readonly amps: number | null;
      readonly inputs: number;
    }
  | { readonly is: 'ac_isolator'; readonly size: SwitchPart | null }
  | { readonly is: 'ac_surge'; readonly surge: SurgeAsked }
  /** `main`: the power of the whole board goes through it; `null`: more than any of the list, or not known. */
  | {
      readonly is: 'breaker';
      readonly main: boolean;
      readonly size: Omit<BomBreaker, 'count'> | null;
    }
  | { readonly is: 'leak'; readonly guard: LeakGuard }
  | { readonly is: 'case'; readonly kind: CompanyCase; readonly size: SwitchPart | null }
  | { readonly is: 'net_meter' };

/** Where a cable goes, by the numbers a person reads; `null` for the only one of its kind. */
export type CableGoes =
  | {
      readonly from: 'string';
      readonly nth: number;
      readonly to: 'inverter' | 'combiner' | 'board';
      readonly at: number | null;
    }
  | {
      readonly from: 'combiner' | 'battery';
      readonly nth: number | null;
      readonly at: number | null;
    }
  /** Into an ACDB: from an inverter, or from the battery of the AC side (`nth` is `null`). */
  | {
      readonly from: 'inverter' | 'ac_battery';
      readonly nth: number | null;
      readonly at: number | null;
    }
  | { readonly from: 'board'; readonly nth: number | null; readonly at: number | null }
  /** The last way, to where solar joins; `main`: from the main ACDB. */
  | { readonly from: 'last'; readonly main: boolean }
  | {
      readonly from: 'earth';
      readonly part: EarthPart;
      readonly wires: number;
      /** The pits that they end at; none for those that end at a frame. */
      readonly to: readonly Earthed[];
    };

/** What feeds an ACDB, or stands under the panels of a line, with its make in its own box. */
export type MadePart = Extract<LinePart, { readonly is: 'inverter' | 'battery' | 'small' }>;

/** What a cable is made as. */
export type CableMade =
  | { readonly is: 'solar'; readonly pick: CablePick }
  /** Two cables, plus and minus, that need not be of the solar kind. */
  | { readonly is: 'pair'; readonly pick: CablePick; readonly hot: boolean }
  | {
      readonly is: 'ac';
      readonly pick: CablePick;
      readonly hot: boolean;
      readonly cores: 2 | 4;
    }
  | { readonly is: 'earth'; readonly mm2: number }
  | { readonly is: 'strip'; readonly size: string };

export interface CableMarked {
  /** The number after the W. */
  readonly mark: number;
  /** `null`: all the earth wires of one kind and one size. */
  readonly cable: CableName | null;
  readonly goes: CableGoes;
  /** `null`: no datasheet says what it carries, or it is not made. */
  readonly made: CableMade | null;
  /** Of one way, with no spare; of all the wires of an earth. `null`: nothing leads there. */
  readonly metres: number | null;
  readonly lossPercent: number | null;
  /** `null`: it is not worked out. */
  readonly state: CableState | null;
  /** The pipe it goes in, mm; a tray past the thickest; `null`: none is asked. */
  readonly pipe: number | 'tray' | null;
}
