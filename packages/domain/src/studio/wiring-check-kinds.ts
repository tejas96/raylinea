import type { SurgeType } from './device-sheets';
import type { WiringAir } from './wiring';
import type { CablePick } from './wiring-cable-size';
import type { BoxId, CableName } from './wiring-ids';

/** A line of *Checks* (`T-M05-006`, `E24`), by its kind: the numbers it says (`wiringChecksOf`). */
export type WiringCheck =
  | { readonly kind: 'cold'; readonly air: WiringAir }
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
    }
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
  | {
      readonly kind: 'surge_dc' | 'surge_ac';
      readonly bothEnds: boolean;
      readonly pastM: number;
      /** A lightning rod stands on the roof: the part takes a part of a strike too. */
      readonly type: SurgeType;
    }
  /** `beside`: how many inverters have none of their own. */
  | { readonly kind: 'dc_switch'; readonly beside: number }
  /** An inverter stands in a room: a switch where the panels' cable enters, and a metal pipe from there. */
  | { readonly kind: 'dc_inside' }
  | {
      readonly kind: 'breaker';
      /** `box`: each inverter's own; `main`: the one before the meter. */
      readonly at: 'box' | 'main';
      /** `null`: more than any breaker there is. */
      readonly breakerA: number | null;
      readonly amps: number;
      readonly times: number;
      readonly count: number;
      readonly phases: 1 | 3;
    }
  | {
      readonly kind: 'ac_cable';
      readonly at: 'box' | 'main';
      readonly cable: CableName;
      readonly pick: CablePick;
      readonly breakerA: number | null;
      readonly lossPercent: number;
    }
  /** An AC cable on a hot roof: it must be of the kind made for 90 °C. */
  | { readonly kind: 'hot_cable'; readonly cable: CableName }
  | { readonly kind: 'ac_switch'; readonly count: number; readonly pastM: number }
  | { readonly kind: 'leak'; readonly mA: number }
  /** What may go out to the street: all of it, up to so many kW, or nothing. */
  | { readonly kind: 'export'; readonly kw: number | null; readonly brands: number }
  | { readonly kind: 'solar_meter' | 'lock_switch' }
  /** The phases of the site's meter; `null`: nobody told, and a check on them is not made. */
  | { readonly kind: 'phases'; readonly phases: 1 | 3 | null }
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
  /** How strong each breaker must be is the power company's to say. */
  | { readonly kind: 'breaker_strength' }
  /** The bars of the main electrical panel carry the street and the sun together. */
  | { readonly kind: 'panel_bars' }
  | { readonly kind: 'diesel'; readonly has: boolean | null }
  /** Cable inside a room that nobody typed is not counted. */
  | { readonly kind: 'inside_metres'; readonly count: number; readonly box: BoxId }
  /** Salt in the air near the sea. */
  | { readonly kind: 'salt'; readonly km: number };
