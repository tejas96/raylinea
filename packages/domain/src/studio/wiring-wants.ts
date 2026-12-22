import type { CableWall } from './cable-surfaces';
import type { WiringCables } from './cables';
import type { PanelLeg } from './panel-row-model';
import type { PanelKind, PanelRow } from './panels';
import type { InverterModel, StudioWiring, WirePlace, WiringAir } from './wiring';
import type { HomeOf } from './wiring-homes';
import type { BoxId, StringId } from './wiring-ids';
import type { AskedBox, LayAnswer, NotLaid, WiringLaid } from './wiring-lay';
import type { WiringRules } from './wiring-lengths';
import type { ModelRefusal } from './wiring-offers';
import type { BoxPlaceRead } from './wiring-place-read';

/**
 * What the page may ask the wiring's worker (`T-M05-006`), and what each answer holds: the offer, a new
 * share of the roof over other inverters, the list of all of them with what each would carry, the ways of
 * the cables, and the sun on the walls.
 */

/** An inverter of the company's catalog; `key` is what the page knows it by. */
export interface CatalogInverter extends Omit<InverterModel, 'id'> {
  readonly key: string;
}

/** What every ask reads of the design. */
export interface WiringOn {
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
  readonly wiring: StudioWiring | null;
  readonly air: WiringAir;
  /** What the site's meter has; `null` while nobody told. */
  readonly phases: 1 | 3 | null;
  /** Panels in shade for much of the day, by key; none while their sun is not known. */
  readonly dark: readonly string[];
  readonly rules: WiringRules;
}

/** An offer as a whole wiring: a yes saves it as it is. */
export interface OfferedWiring extends WiringLaid {
  readonly key: string;
  readonly count: number;
  /** Every inverter holds what suits its kW. */
  readonly inBand: boolean;
  /** Where one of them stops, the others still give near their part. */
  readonly standsAlone: boolean;
}

/** Why nothing is offered. */
export type NoOffer =
  | 'no_model'
  /** No string can start, or the smallest inverter is far too big for so few panels. */
  | 'too_few'
  | 'none_fits'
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
      readonly inBand: boolean;
      readonly over: boolean;
    }
  | { readonly key: string; readonly why: ModelRefusal };

export interface WiringOffered {
  readonly best: OfferedWiring | null;
  readonly spare: OfferedWiring | null;
  /** The phases it is worked out for: a guess while the meter is not known. */
  readonly phases: 1 | 3;
  readonly none: {
    readonly why: NoOffer;
    /** The fewest panels a string needs here; `null` where no inverter says. */
    readonly least: number | null;
    /** The nearest ones, for the card that says what would solve it. */
    readonly near: readonly ModelLine[];
  } | null;
}

/** A new share of the roof, and what the card says of it. */
export interface WiringCounted {
  readonly answer: LayAnswer;
  /** The most inverters this roof can feed, and the fewest panels one needs to start. */
  readonly most: number;
  readonly least: number;
  /** The size was changed to one that fits the number better: from and to, by key. */
  readonly swapped: { readonly from: string | null; readonly to: string } | null;
  /** A size that would fit the number better, where a person's own choice stays. */
  readonly better: string | null;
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

/** The cables, and what each inverter's place is like. */
export interface WiringRouted {
  readonly cables: WiringCables;
  readonly places: ReadonlyMap<BoxId, BoxPlaceRead>;
}

/** Every ask by its name, with its answer. */
export interface WiringWants {
  readonly offers: {
    readonly ask: { readonly models: readonly CatalogInverter[] };
    readonly answer: WiringOffered;
  };
  readonly count: {
    readonly ask: {
      readonly boxes: readonly AskedBox[];
      readonly models: readonly Omit<InverterModel, 'id'>[];
      readonly stays: readonly StringId[];
      /** Other sizes of the brand in use, which the studio may pick for the number. */
      readonly sizes: readonly CatalogInverter[];
      /** A person keeps the size they have. */
      readonly keep: boolean;
    };
    readonly answer: WiringCounted;
  };
  readonly choices: {
    readonly ask: {
      readonly models: readonly CatalogInverter[];
      /** One inverter changes, by its place in the list; `null`: all of them, as many as suit. */
      readonly one: number | null;
    };
    readonly answer: readonly ModelLine[];
  };
  readonly cables: {
    readonly ask: {
      readonly wiring: StudioWiring;
      /** The legs the Structure step made, by row; none where the steel is not made. */
      readonly legs: Readonly<Record<string, readonly PanelLeg[]>>;
    };
    readonly answer: WiringRouted;
  };
  readonly walls: { readonly ask: object; readonly answer: readonly WallHours[] };
  /** Where the studio itself would stand a thing that a person moves. */
  readonly homes: {
    readonly ask: { readonly wiring: StudioWiring; readonly of: HomeOf };
    readonly answer: readonly WirePlace[];
  };
}
export type WiringWant = keyof WiringWants;
export type WiringAskOf<Want extends WiringWant> = WiringOn & WiringWants[Want]['ask'];
