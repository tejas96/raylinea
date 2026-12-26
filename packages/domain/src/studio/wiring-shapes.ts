import type { GroundPoint } from './ground';
import type { ModelPoint } from './roof-scene';
import type { InverterModel } from './wiring';
import type { SupplyRefusal } from './wiring-supply';

/**
 * What the studio's kernel says of a wiring, as the screens read it: shapes and one list of
 * names, so the index holds them and no device takes the kernel in with them.
 */

/** Why no wiring stands: none was asked for, no string length fits, too few panels, or too many boxes. */
export type NoPlan = 'no_box' | 'no_length' | 'too_few' | 'too_many';

/** Why none was laid: the maker's reason, no place for an inverter, or more than a design holds. */
export type NotLaid = NoPlan | 'no_place' | 'full';

/** Why a model is not for this roof. */
export type ModelRefusal =
  | SupplyRefusal
  | NoPlan
  | 'no_sheet'
  /** One string gives more in a short circuit than any of its inputs stands. */
  | 'short_over'
  /** The same, but its datasheet does not say what an input stands: that is guessed. */
  | 'short_guess'
  /** One of several changes, and another that stays takes none of these panels: only all of them can change. */
  | 'others_unfit'
  /** A small inverter works only on the power company's line, and there is none. */
  | 'needs_grid';

/** An inverter of the company's catalog; `key` is what the page knows it by. */
export interface CatalogInverter extends Omit<InverterModel, 'id'> {
  readonly key: string;
}

/** Why nothing is offered. */
export type NoOffer =
  | 'no_model'
  /** No string can start, or a few panels more and the smallest inverter is no longer far too big. */
  | 'too_few'
  | 'none_fits'
  /** The meter has one phase, and the roof needs row after row of small inverters on it. */
  | 'one_phase'
  | Extract<NotLaid, 'no_place' | 'full'>;

/** What a model would carry here, so many of it; or why it is not for this roof. */
export type ModelLine =
  | {
      readonly key: string;
      readonly count: number;
      /** The fewest and the most panels on one of them. */
      readonly panels: readonly [number, number];
      /** Where one of several changes: the fewest and the most on the others then. */
      readonly others: readonly [number, number] | null;
      /** Panels it would leave on no string. */
      readonly left: number;
      /** How well they are filled: right, bigger than the roof needs, short of its power, or past the datasheet. */
      readonly load: 'right' | 'big' | 'full' | 'over';
    }
  /** Small ones, one under each panel or each few: how many, on how many lines. */
  | {
      readonly key: string;
      readonly units: number;
      readonly lines: number;
      /** The most panels on one line. */
      readonly longest: number;
      readonly left: number;
    }
  | { readonly key: string; readonly why: ModelRefusal };

/** One side of a roof's walls, seen from outside. */
export interface CableWall {
  readonly roof: number;
  readonly id: string;
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  readonly lengthM: number;
  /** One metre along it, and one metre out of it. */
  readonly along: GroundPoint;
  readonly out: GroundPoint;
}

/** One metre of a wall: its hours of sun a day at a person's height, and where it starts and ends. */
export interface WallMetre {
  readonly hours: number;
  readonly floorM: number;
  readonly topM: number;
}

/** The sun on a wall, at every metre along it from `from`. */
export interface WallHours {
  readonly wall: CableWall;
  readonly metres: readonly WallMetre[];
}

/** Where the 3D draws a thing of the wiring, and how it stands there. */
export interface WiredPose {
  /** The middle of its case. */
  readonly middle: ModelPoint;
  /** The compass way it looks. */
  readonly faceDeg: number;
  /** What a person stands on before it. */
  readonly floorM: number;
  /** On its own stand, and not on a wall. */
  readonly stands: boolean;
  /** In a room: the house hides it. */
  readonly inside: boolean;
}

/** What is earthed, the one that matters most first: a market that asks for one pit has the inverter's. */
export const EARTHED = ['inverter', 'panels', 'lightning'] as const;
export type Earthed = (typeof EARTHED)[number];

/** A pit in the ground, and what it is there for. */
export interface EarthPitStands {
  readonly of: Earthed;
  readonly at: GroundPoint;
}
