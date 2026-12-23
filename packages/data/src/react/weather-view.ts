import type { WeatherFact, WeatherFactKey } from '@raylinea/contracts';
import type {
  CodeWindBand,
  ModelPoint,
  PackLabel,
  Read,
  SightAt,
  SteelTapRefusal,
  WindWay,
} from '@raylinea/domain';

/**
 * The weather view of the Structure step: one chip a fact, each with one
 * short line, one picture on the customer's own roof and its source. Facts only: never a word about
 * the steel. The words are the screen's; this names what each chip shows.
 */

/** The chips, in their order on the screen. */
export const WEATHER_CHIPS = ['wind', 'storms', 'edges', 'rain', 'heat', 'snow', 'all'] as const;
export type WeatherChip = (typeof WEATHER_CHIPS)[number];

/** Who said a fact, and the day it was read. */
export interface WeatherSaid {
  readonly source: string;
  readonly at: string;
  readonly oneSource: boolean;
}

/** A fact's value as the server sends it, without its `null`. */
export type WeatherValue<K extends WeatherFactKey> = NonNullable<
  Extract<WeatherFact, { readonly key: K }>['value']
>;

/**
 * A fact of the place as a screen reads it: still being asked, not known (who would hold it, where
 * the server names one), or its value with who said it. `value` and `said` stand on every kind, so a
 * reader that only prints them needs no switch.
 */
export type PlaceFact<Value> =
  | { readonly kind: 'coming'; readonly value: null; readonly said: null }
  | { readonly kind: 'unknown'; readonly value: null; readonly said: WeatherSaid | null }
  | { readonly kind: 'known'; readonly value: Value; readonly said: WeatherSaid };

/** A fact of the weather route, as the view reads it. */
export type WeatherRead<K extends WeatherFactKey> = PlaceFact<WeatherValue<K>>;

/** Every fact the view knows, by its key. */
export type WeatherFacts = { readonly [K in WeatherFactKey]: WeatherRead<K> };

/** The wind from each side, at the side looked at. */
export interface WindShown {
  /** The side looked at, by its place among the sides; it starts where most hours come from. */
  readonly side: number;
  /** The side looked at is the one most hours come from. */
  readonly top: boolean;
  readonly sides: readonly { readonly deg: number; readonly share: number }[];
  readonly way: WindWay;
  /** The hours from this side and the two beside it, of 100. */
  readonly near: number;
  readonly lowKmh: number;
  readonly highKmh: number;
  /** Where the side looked at is the first wind: the second one, where it counts. */
  readonly second: WindWay | null;
  /** Two sources agree on this many of 100 hours; `null`: one source only. */
  readonly agree: number | null;
  /** The sources agree too little: the sides are not drawn (`WIND_AGREE_LEAST`). */
  readonly loose: boolean;
  readonly said: WeatherSaid;
}

/** The code's wind. */
export type CodeWindShown =
  | { readonly kind: 'coming' }
  | {
      readonly kind: 'bands';
      /** The band over most of the district first. */
      readonly bands: readonly CodeWindBand[];
      readonly code: string;
      readonly years: number;
      readonly said: WeatherSaid;
    }
  /** The site has no district set: one link to the site's details. */
  | { readonly kind: 'district' }
  /** The market's code has no row for this district. */
  | { readonly kind: 'district_unknown' }
  /** The market's pack holds no code facts yet. */
  | { readonly kind: 'country_unknown' };

/** A cyclone that passed near, its wind in km/h as its agency gave it. */
export interface CycloneShown {
  readonly name: string | null;
  readonly day: string;
  readonly km: number;
  readonly kmh: number | null;
  readonly agency: string | null;
}

/** Storms near here, each wind in km/h. */
export interface StormsShown {
  /** The nearest cyclone; `null` with none, or while they are not known. */
  readonly nearest: CycloneShown | null;
  /** The strongest gust a station measured near; `null` with none measured, or not known. */
  readonly gustKmh: number | null;
}

/** Where wind lifts hardest: the strip of the market's code, from each roof's true size. */
export interface EdgesShown {
  /** Each strip's width, m, each once. */
  readonly widthsM: readonly number[];
  readonly inStrip: number;
  readonly panels: number;
  readonly source: string;
}

/** Rain on the roofs with panels. */
export interface RainShown {
  readonly roofs: number;
  /** The wettest day on them; `null` while that day is not known. */
  readonly litres: number | null;
  readonly drains: number;
  /** A tap on a slab's floor sets a drain there: an editor, with a slab among the roofs. */
  readonly tapDrains: boolean;
  /** Every slab here holds the most drains a roof keeps (that many): a tap sets no other; else `null`. */
  readonly most: number | null;
  /** The last tap set no drain, and why; `null` once the design changes, or none was refused. */
  readonly refused: SteelTapRefusal | null;
}

/** Heat on the longest bar. */
export interface HeatShown {
  /** The longest bar, m; `null` while the steel is not made. */
  readonly longestM: number | null;
  readonly growthMm: number | null;
  /** Steel in the summer sun, °C. */
  readonly sunC: number | null;
}

export interface WeatherMoves {
  readonly pick: (chip: WeatherChip) => void;
  /** The wind's side looked at, by its place among the sides. */
  readonly side: (side: number) => void;
  /** *Play*: the wind turns round the compass, side by side, until pressed again. */
  readonly play: () => void;
  /** × in the chips' corner, on a phone and a laptop alike: on All facts it goes back to the chips. */
  readonly close: () => void;
  /** Esc (the phone's back): All facts goes back to the chips, `true`; `false` where it is not open. */
  readonly back: () => boolean;
  /** A factory, a chemical plant or a power plant within 1 km: asked once, kept for the engineer. */
  readonly factory: (yes: boolean) => void;
  /** The land round the house (`SteelLand`): its class of the market's wind code, and a hill; kept for the engineer. */
  readonly land: (said: { readonly terrain?: string; readonly hill?: boolean }) => void;
  /** *Engineer's list* (`W08`): the list where every fact of the place stands. */
  readonly engineer: () => void;
  /** A tap on the map while Rain shows: on a slab's floor it sets a drain, `true`; else `false`. */
  readonly tapAt: (sight: SightAt) => boolean;
}

export interface WeatherScreen {
  /**
   * The first answer is still out, the api could not be reached (with *Try again*), or
   * it is in: the day of the answer.
   */
  readonly read: Read<string>;
  /**
   * An ask again failed after facts were read: those stay, each still missing says the weather could
   * not be read, and this asks again; `null` while none failed, while an ask is out, and while nothing
   * was read (`read` is failed then).
   */
  readonly failed: (() => void) | null;
  readonly on: WeatherChip;
  readonly facts: WeatherFacts;
  /** The rose, once known. */
  readonly wind: WindShown | null;
  /** The wind turns round the compass by itself. */
  readonly playing: boolean;
  readonly codeWind: CodeWindShown;
  readonly storms: StormsShown;
  /** `null` where the market's code names no strip. */
  readonly edges: EdgesShown | null;
  readonly rain: RainShown;
  readonly heat: HeatShown;
  /** Chips with nothing to show here: drawn faint, still pressed. */
  readonly resting: readonly WeatherChip[];
  /** What a person said of a factory within 1 km; `null`: not said yet. */
  readonly factory: boolean | null;
  /**
   * The land round the house as the market's wind code sorts it, and what a person said of it; `null`
   * where the market's pack names no classes, so it is not asked.
   */
  readonly land: {
    readonly code: string;
    readonly classes: readonly { readonly short: string; readonly label: PackLabel }[];
    readonly terrain: string | null;
    readonly hill: boolean | null;
  } | null;
  readonly editable: boolean;
  readonly moves: WeatherMoves;
}

/** A dry rain arrow on the roof: from where the water lands to where it runs. */
export type WeatherFlow = readonly [ModelPoint, ModelPoint];

/** What the scene draws of the weather, on the customer's own roofs. */
export interface WeatherDrawn {
  /** The chip shown; `null` while the weather is closed. */
  readonly on: WeatherChip | null;
  /** The middle of the roofs with panels at their top, and how far round it the ring stands, m. */
  readonly middle: ModelPoint;
  readonly reachM: number;
  /** The wind's sides, each with its share of 100 hours; `null` where not drawn. */
  readonly rose: {
    readonly sides: readonly { readonly deg: number; readonly share: number }[];
    readonly side: number;
  } | null;
  /** The edge strips, each a four-cornered piece lying on its roof. */
  readonly strips: readonly (readonly ModelPoint[])[];
  readonly drains: readonly ModelPoint[];
  readonly flows: readonly WeatherFlow[];
  /** The longest bar, and how much it grows. */
  readonly bar: {
    readonly from: ModelPoint;
    readonly to: ModelPoint;
    readonly lengthM: number;
    readonly growthMm: number;
  } | null;
  /** The deepest snow, on every panel; `null` with none to draw. */
  readonly snowCm: number | null;
}

export const NO_WEATHER_DRAWN: WeatherDrawn = {
  on: null,
  middle: { east: 0, north: 0, up: 0 },
  reachM: 0,
  rose: null,
  strips: [],
  drains: [],
  flows: [],
  bar: null,
  snowCm: null,
};
