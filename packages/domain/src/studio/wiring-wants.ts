import type { WiringCables } from './cables';
import type { PanelLeg } from './panel-row-model';
import type { PanelKind, PanelRow } from './panels';
import type { InverterModel, StudioWiring, WirePlace, WiringAir } from './wiring';
import type { EarthFrame } from './wiring-earth-frames';
import type { HomeOf } from './wiring-homes';
import type { BoxId, StringId } from './wiring-ids';
import type { LayAnswer, WiringLaid } from './wiring-lay';
import type { AskedBox } from './wiring-lay-places';
import type { WiringRules } from './wiring-lengths';
import type { BoxPlaceRead } from './wiring-place-read';
import type { CatalogInverter, ModelLine, NoOffer, WallHours } from './wiring-shapes';

/**
 * What the page may ask the wiring's worker, and what each answer holds: the offer, a new
 * share of the roof over other inverters, the list of all of them with what each would carry, the ways of
 * the cables, and the sun on the walls.
 */

/** What every ask reads of the design. */
export interface WiringOn {
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
  readonly wiring: StudioWiring | null;
  readonly air: WiringAir;
  /** What the site's meter has; `null` while nobody told. */
  readonly phases: 1 | 3 | null;
  /** The site has no meter: a battery runs it. */
  readonly offGrid: boolean;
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

/** A small inverter of the catalog laid over a design. */
export interface OfferedLines extends WiringLaid {
  readonly key: string;
  readonly units: number;
}

export interface WiringOffered {
  readonly best: OfferedWiring | null;
  readonly spare: OfferedWiring | null;
  /** The phases it is worked out for: a guess while the meter is not known. */
  readonly phases: 1 | 3;
  readonly none: {
    readonly why: NoOffer;
    /** The fewest panels an inverter needs here, for `too_few`; 0 where panels are not what is missing. */
    readonly least: number;
    /** A string asks for them: they face one way. Else it is the kW that is missing. */
    readonly oneWay: boolean;
    /** The nearest ones, for the card that says what would solve it. */
    readonly near: readonly ModelLine[];
    /** Small inverters under the panels, which need no string; `null` with none in the catalog that suits. */
    readonly small: OfferedLines | null;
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

/** The cables, and what the place of each inverter and of each battery is like. */
export interface WiringRouted {
  readonly cables: WiringCables;
  readonly places: ReadonlyMap<BoxId, BoxPlaceRead>;
  /** By what the battery joins. */
  readonly batteries: ReadonlyMap<BoxId | 'ac', BoxPlaceRead>;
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
  /** One small inverter under every panel, or only under those on no string. */
  readonly lines: {
    readonly ask: { readonly model: CatalogInverter; readonly freeOnly: boolean };
    readonly answer: LayAnswer;
  };
  readonly cables: {
    readonly ask: {
      readonly wiring: StudioWiring;
      /** The legs the Structure step made, by row; none where the steel is not made. */
      readonly legs: Readonly<Record<string, readonly PanelLeg[]>>;
      /** Its frames, each one piece for the earth; none for a row whose steel it does not tell. */
      readonly frames: readonly EarthFrame[];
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
