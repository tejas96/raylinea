import { z } from 'zod';

/*
 * The weather at a design's site (`T-M05-005`, the Structure step): one fact a chip, each with its
 * source and the day it was read. Facts only — never a word about the steel (`F8-25`). A model's
 * worst gust or worst rain is never one of them: models miss the record by half.
 *
 * A fact's `value` is `null` where it is not known: a source has not answered yet or failed, one of
 * our own tables is not loaded yet, or the market holds no code facts. Where the sources did answer
 * and hold nothing near, the fact says so: a station fact is `none` (no station near at all),
 * cyclones and quakes are `[]`.
 */

const said = {
  /**
   * Who measured or wrote it, as the server names it: `NOAA GSOD`, `IMD`, `BMTPC`, `IBTrACS`… A name,
   * never translated. A fact not known names the source that would hold it.
   */
  source: z.string().min(1),
  /** The day it was read, `YYYY-MM-DD`: an outside answer's, a table's load or reading, else today. */
  at: z.string().date(),
  /** No second source was found that holds it; `false` for a fact not known. */
  oneSource: z.boolean(),
};

const day = z.string().date();
const share = z.number().min(0).max(100);
const ms = z.number().nonnegative();
const km = z.number().nonnegative();
/** The site has no district set: the code's facts need it, and the app never guesses one. */
const needsDistrict = z.object({ needsDistrict: z.literal(true) });
/**
 * Every source the fact waits on answered, and no station lies within `withinKm`
 * (`WEATHER_STATION_REACH_KM`) of the EXACT pin, neither one read nor one only found: "No station
 * within … has measured…", not "Not known". A station within reach that was not read, or was read
 * and holds no record of the fact, makes the fact `null` instead.
 */
const noneWithin = z.object({ none: z.literal(true), withinKm: z.number().positive() });

const metresUp = z.number().nullable().optional();
/** The air of one station, and how high that station stands above the sea, in metres. */
const airStation = z.object({
  lowC: z.number(),
  highC: z.number(),
  station: z.string(),
  km,
  heightM: metresUp,
});

const fact = <K extends string, V extends z.ZodTypeAny>(key: K, value: V) =>
  z.object({ key: z.literal(key), value: value.nullable(), ...said });

/**
 * A fact of the market's code, read from one of its district tables: `version` names the table's
 * edition and the day it was read, so the engineer's list says which it used; `null` where the market
 * holds no code facts yet.
 */
const codeFact = <K extends string, V extends z.ZodTypeAny>(key: K, value: V) =>
  fact(key, value).extend({ version: z.string().min(1).nullable() });

export const weatherFactSchema = z.discriminatedUnion('key', [
  /** Where the wind comes from: 16 sides clockwise from north, each with its share of the hours. */
  fact(
    'wind_rose',
    z.object({
      sides: z.array(z.object({ deg: z.number().min(0).lt(360), share, lowMs: ms, highMs: ms })),
      /** How far a second source agrees, 0–100; `null` with one source. */
      agree: share.nullable(),
    }),
  ),
  /**
   * The code's wind: each band of the district, one speed or the two the source joins, and the share
   * of the district it covers. The engineer picks.
   */
  codeFact(
    'code_wind',
    z.union([
      z.object({
        bands: z.array(z.object({ ms: z.array(ms).min(1), share })),
        code: z.string(),
        years: z.number().int().positive(),
      }),
      needsDistrict,
    ]),
  ),
  /** The strongest gust a station measured, within `WEATHER_STATION_REACH_KM` of the pin. */
  fact('gust', z.union([z.object({ ms, day, station: z.string(), km }), noneWithin])),
  /**
   * Cyclones that passed within `WEATHER_CYCLONE_REACH_KM` of the pin at cyclone strength since
   * `WEATHER_CYCLONES_SINCE_YEAR`, nearest first; `ms` is the agency's own wind where that stretch
   * of the track has one, and `agency` whose it is.
   */
  fact(
    'cyclones',
    z.array(
      z.object({
        name: z.string().nullable(),
        day,
        km,
        ms: ms.nullable(),
        agency: z.string().nullable(),
      }),
    ),
  ),
  /** The wettest day: the weather office's list, else a station's within the stations' reach. */
  fact(
    'rain_day',
    z.union([z.object({ mm: z.number().nonnegative(), day, station: z.string(), km }), noneWithin]),
  ),
  /** The worst hour, only where a free official figure exists. */
  fact(
    'rain_hour',
    z.object({ mm: z.number().nonnegative(), years: z.number().positive(), source: z.string() }),
  ),
  /**
   * The lowest and highest air of one station with a long record. The heights and the far stations are
   * read by the Wiring step (`T-M05-006`); an api from before them sends none.
   */
  fact('heat', z.union([airStation, noneWithin])).extend({
    /** How high the site stands above the sea, in metres; `null` where it is not known. */
    siteM: metresUp,
    /**
     * Where `value` names no air: the nearest stations that kept it, up to
     * `WEATHER_FAR_STATION_REACH_KM` away, each with who measured it. Empty where there is
     * none; absent while the search for them has not answered.
     */
    far: z.array(airStation.extend({ source: z.string().min(1) })).optional(),
  }),
  /**
   * The deepest snow a station measured; `none` where the air never fell under
   * `WEATHER_NO_SNOW_ABOVE_C`.
   */
  fact(
    'snow',
    z.union([z.object({ cm: z.number().nonnegative(), day }), z.object({ none: z.literal(true) })]),
  ),
  /** How far the sea is; past the search's reach (`WEATHER_SEA_REACH_KM`), only that it is farther. */
  fact('sea_km', z.union([z.object({ km }), z.object({ moreThanKm: km })])),
  /** The code's earthquake zones of the district, each with its share. */
  codeFact(
    'quake_zone',
    z.union([
      z.object({ zones: z.array(z.object({ zone: z.string(), share })), code: z.string() }),
      needsDistrict,
    ]),
  ),
  /** The strongest past quakes within `WEATHER_QUAKE_REACH_KM` of the pin, strongest first. */
  fact('quakes', z.array(z.object({ mag: z.number(), day, km }))),
]);
export type WeatherFact = z.infer<typeof weatherFactSchema>;
export type WeatherFactKey = WeatherFact['key'];

const keyed = z.object({ key: z.string() });

/**
 * The facts this reader knows: one whose `key` it does not know — a fact a later server added — is
 * left out, never a refusal of the whole answer by a phone not updated yet. A fact it knows is read
 * strictly.
 */
function knownFactsOnly(items: unknown): unknown {
  if (!Array.isArray(items)) return items;
  return items.filter((item: unknown) => {
    const read = keyed.safeParse(item);
    return !read.success || weatherFactSchema.optionsMap.has(read.data.key);
  });
}

export const siteWeatherSchema = z.object({
  /**
   * Outside sources, or our own tables, are still being read for this place: the page asks again
   * while it is `true`.
   */
  asking: z.boolean(),
  /** The day of this answer, `YYYY-MM-DD`. */
  asOf: z.string().date(),
  facts: z.preprocess(knownFactsOnly, z.array(weatherFactSchema)),
});
export type SiteWeatherWire = z.infer<typeof siteWeatherSchema>;
