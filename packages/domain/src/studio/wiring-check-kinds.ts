import type { WiringCables } from './cables';
import type { LeakGuard, SurgeAsked } from './device-sheets';
import type { StudioDocument } from './document';
import type { RoofName } from './roof-names';
import type { ObjectKind } from './site-objects';
import type { StudioWiring, WiringAir } from './wiring';
import type { BreakerKind, CablePick } from './wiring-cable-size';
import type { WiringSupply } from './wiring-faults';
import type { BoxId, CableName } from './wiring-ids';
import type { WiringRules } from './wiring-lengths';
import type { SmallFit } from './wiring-lines';
import type { WiringWorked } from './wiring-protect';
import type { WiringRead } from './wiring-reads';

/** What *Checks* reads: the design, its wiring, and what the step worked out of them. */
export interface ChecksAsk {
  readonly document: StudioDocument;
  readonly wiring: StudioWiring;
  readonly read: WiringRead;
  /** The cables and what each carries; `null` until they are known. */
  readonly made: { readonly cables: WiringCables; readonly worked: WiringWorked } | null;
  /** How far the sea is, where it is near enough to eat metal; `null`: it is not, or not known. */
  readonly saltKm: number | null;
  /** What stands highest over the LAs of its building; `null`: nothing does, or there is no LA. */
  readonly overRod: OverRod | null;
  readonly supply: WiringSupply;
  /** Our own air for the site, whatever a person typed; `null` while no station says it. */
  readonly airOurs: WiringAir | null;
  readonly rules: WiringRules;
}

/** Something on a building that stands higher than every LA of it. */
export interface OverRod {
  /** Its own id: a thing's, or a roof's. */
  readonly id: string;
  readonly is: { readonly thing: ObjectKind } | { readonly roof: RoofName };
  readonly byM: number;
}

/**
 * What a breaker and its cable serve: each inverter, each line of small ones, a battery, each AC board on its
 * way to the main one, or all of it.
 */
export type FeedsAt = 'box' | 'line' | 'battery' | 'board' | 'main';

/** A line of *Checks*, by its kind: the numbers it says (`wiringChecksOf`). */
export type WiringCheck =
  /** `ours`: our own dawn, where the one typed is much warmer (`dawnPassed`). */
  | { readonly kind: 'cold'; readonly air: WiringAir; readonly ours: number | null }
  /** The string nearest its limit, on the coldest dawn and the hottest day; what the inverter takes. */
  | {
      readonly kind: 'volts';
      readonly string: number;
      readonly coldV: number;
      readonly hotV: number;
      readonly fromV: number;
      readonly toV: number;
      /** It is over what the inverter works at: on a cold dawn that waits until the volts are under `toV`. */
      readonly waits: boolean;
    }
  | {
      readonly kind: 'input';
      readonly box: number;
      readonly input: number;
      readonly workA: number;
      readonly maxA: number;
      readonly shortA: number;
      readonly mostShortA: number;
      /** Its datasheet gives no `mostShortA`: it is worked out. */
      readonly guessed: boolean;
      /** More than `maxA` or than `mostShortA`: the inverter cuts the first, the second may break it. */
      readonly over: 'work' | 'short' | null;
    }
  /** The panel on a small inverter to look at first. */
  | ({ readonly kind: 'small' } & SmallFit)
  /** `fuseA` null: none is needed with so many strings on an input; `from`: with so many one is, `null` never. */
  | {
      readonly kind: 'fuse';
      readonly fuseA: number | null;
      readonly strings: number;
      readonly from: number | null;
    }
  | {
      readonly kind: 'dc_cable';
      /** The one that loses the most. */
      readonly cable: CableName;
      readonly mm2: readonly number[];
      readonly lossPercent: number;
      readonly mostPercent: number;
    }
  /** The SPDs. `type`: with an LA on the roof the part takes a part of a strike too. */
  | {
      readonly kind: 'surge_dc';
      readonly type: SurgeAsked;
      readonly pastM: number;
      /** One at the panels too. */
      readonly bothEnds: boolean;
      /** What the inverters have inside is enough at their end. */
      readonly inside: boolean;
    }
  | {
      readonly kind: 'surge_ac';
      readonly type: SurgeAsked;
      readonly pastM: number;
      /** Where the grid's end has it: with no meter, the AC board. */
      readonly at: 'meter' | 'board';
      /** The one at the inverters' end of a long way: small ones have theirs in the ACDB. `null`: no way is long. */
      readonly inverter: 'beside' | 'inside' | 'board' | null;
      /** Another way is not drawn to its end, so nobody can say whether it is long. */
      readonly unknown: boolean;
    }
  /** So many inverters have a DC box before them, with the isolator and the SPD in it. */
  | { readonly kind: 'dc_box'; readonly count: number }
  /** Of the inverters with no DC box; `beside`: how many of them have none of their own. */
  | { readonly kind: 'dc_switch'; readonly beside: number }
  /** An inverter stands in a room: a switch where the panels' cable enters, and a metal pipe from there. */
  | { readonly kind: 'dc_inside' }
  | {
      readonly kind: 'breaker';
      readonly at: FeedsAt;
      /** `null`: more than any breaker there is. */
      readonly breaker: { readonly amps: number; readonly kind: BreakerKind } | null;
      readonly amps: number;
      readonly times: number;
      readonly count: number;
      readonly poles: 2 | 4;
    }
  | {
      readonly kind: 'ac_cable';
      readonly at: FeedsAt;
      /** The one that loses the most. */
      readonly cable: CableName;
      /** Every size there is among them, the thinnest first. */
      readonly picks: readonly CablePick[];
      /** One of them carries less than its breaker lets through: a size that a person picked. */
      readonly thin: boolean;
      /** What the rule allows on a whole way, where the way of one of them loses more; `null`: none does. */
      readonly overPercent: number | null;
      readonly breakerA: number | null;
      readonly lossPercent: number;
    }
  /** An AC cable on a hot roof: it must be of the kind made for 90 °C. */
  | { readonly kind: 'hot_cable'; readonly cable: CableName }
  /** Where the strings of central inverters come together: how many, each string with its fuse. */
  | {
      readonly kind: 'combiners';
      readonly count: number;
      /** The most strings on one. */
      readonly strings: number;
      /** `null`: more than any of the list. */
      readonly switchA: number | null;
      /** Every size there is among their cables, the thinnest first. */
      readonly picks: readonly CablePick[];
    }
  /** The cable from a battery to its inverter; `fuseA` null: past the list. */
  | {
      readonly kind: 'battery_cable';
      readonly cable: CableName;
      readonly amps: number;
      /** The datasheet gives no amps: worked out from its kW at its lowest volts. */
      readonly guessed: boolean;
      readonly fuseA: number | 'inside' | null;
      readonly pick: CablePick;
      readonly lossPercent: number;
      readonly mostPercent: number;
      /** So thick that a person must look whether the inverter's battery port takes it. */
      readonly askPort: boolean;
    }
  /** So many small parts under the panels: they win back shade, or `shutsOff`: they only cut a panel off. */
  | {
      readonly kind: 'parts';
      readonly count: number;
      readonly name: string;
      readonly shutsOff: boolean;
    }
  /** Where a battery never stands; `air`: one of lead gives off gas. */
  | { readonly kind: 'battery_place'; readonly air: boolean }
  /** Two inverters that each hold a battery feed two parts of the house, never one. */
  | { readonly kind: 'battery_apart'; readonly count: number }
  /** No meter: how long the batteries run the house with no sun, at a load of 1 kW; `null`: not known. */
  | { readonly kind: 'cloudy'; readonly hours: number | null }
  | { readonly kind: 'ac_switch'; readonly count: number; readonly pastM: number }
  | { readonly kind: 'leak'; readonly guard: LeakGuard }
  /** What may go out to the street: all of it, up to so many kW, or nothing. */
  | { readonly kind: 'export'; readonly kw: number | null; readonly brands: number }
  | { readonly kind: 'solar_meter' | 'lock_switch' }
  /** The phases of the site's meter; `null`: nobody told, and a check on them is not made. */
  | { readonly kind: 'phases'; readonly phases: 1 | 3 | null }
  /** No line comes to the house, as a person said. */
  | { readonly kind: 'no_meter' }
  /** Nobody told the load on the bill: it is not checked. */
  | { readonly kind: 'no_load' }
  /** The market's pack knows no rule of its own for a string's volts. */
  | { readonly kind: 'no_rule' }
  /** A number that a panel's datasheet leaves out, and what is taken for it. */
  | { readonly kind: 'panel_guess'; readonly of: 'heat' | 'system_volts'; readonly value: number }
  /** So many cables go over a walkway: each over a small bridge. */
  | { readonly kind: 'bridge'; readonly count: number }
  /** An inverter on open ground: water, and a cable in the earth. */
  | { readonly kind: 'ground' }
  /** Where solar joins the house: `own` at a main electrical panel of its own, else at the meter. */
  | { readonly kind: 'joins'; readonly own: boolean }
  | { readonly kind: 'relay'; readonly aboveKva: number }
  | {
      readonly kind: 'earth';
      readonly pits: number;
      readonly mostOhm: number;
      readonly mm2: number;
      readonly boxMm2: number;
      readonly rod: boolean;
    }
  | ({ readonly kind: 'la_low' } & OverRod)
  /** How strong each breaker must be is the power company's to say. */
  | { readonly kind: 'breaker_strength' }
  /** The bars of the main electrical panel carry the street and the sun together. */
  | { readonly kind: 'panel_bars' }
  | { readonly kind: 'diesel'; readonly has: boolean | null }
  /** Cable inside a room that nobody typed is not counted. */
  | { readonly kind: 'inside_metres'; readonly count: number; readonly box: BoxId }
  /** Salt in the air near the sea. */
  | { readonly kind: 'salt'; readonly km: number };
