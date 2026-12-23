/*
 * The reach of each weather fact round a site's pin (`T-M05-005`, the Structure step's weather):
 * what counts as "near here". One home for the server that picks the facts and the view that names
 * the distance.
 */

/** A station's records count up to this far from the pin: farther, its weather is another place's. */
export const WEATHER_STATION_REACH_KM = 60;
/**
 * With no air measured within that, the nearest stations are named up to this far: a string is cut for
 * the coldest dawn, so a careful guess is worth more there than no number (`T-M05-006`).
 */
export const WEATHER_FAR_STATION_REACH_KM = 600;
/**
 * The shortest record whose lowest and highest are shown as the place's, and so whose lowest can say "no
 * snow". A shorter one says nothing.
 */
export const WEATHER_LEAST_AIR_YEARS = 10;
/** How many far stations are named, the nearest first. */
export const WEATHER_FAR_STATIONS = 3;
/** Cyclones that passed within this of the pin are named. */
export const WEATHER_CYCLONE_REACH_KM = 100;
/** The first year cyclones are named from: the satellite years, when every basin's tracks are whole. */
export const WEATHER_CYCLONES_SINCE_YEAR = 1980;
/** A storm counts from cyclone strength, in knots: a "cyclonic storm" in IMD's words. */
export const WEATHER_CYCLONE_KT = 34;
/** Past quakes count up to this far from the pin. */
export const WEATHER_QUAKE_REACH_KM = 300;
/** The sea is looked for this far; past it, only that it is farther. */
export const WEATHER_SEA_REACH_KM = 600;
/** Snow is not looked for where the air never fell under this, °C. */
export const WEATHER_NO_SNOW_ABOVE_C = 2;
/** The sides a wind rose is told in, clockwise from north. */
export const WEATHER_ROSE_SIDES = 16;
/**
 * The levels the server keeps the coast at: drawn to 20 m in quarter-degree cells, and to 500 m in
 * whole degrees for the search round a pin. Its table (`coastline`) and the server's reader share it.
 */
export const COAST_LEVELS = ['fine', 'coarse'] as const;
export type CoastLevel = (typeof COAST_LEVELS)[number];

/**
 * Past these a station's reading is a broken row, never a record: the strongest gust ever measured
 * (113.2 m/s, Barrow Island 1996), the hottest air (57 °C), the wettest day (1.8 m, Réunion 1952)
 * and the deepest snow (11.8 m, Japan 1927), each rounded up, so the record itself still reads.
 */
export const WEATHER_MOST_GUST_MS = 114;
export const WEATHER_MOST_AIR_C = 60;
export const WEATHER_MOST_RAIN_DAY_MM = 2_000;
export const WEATHER_MOST_SNOW_CM = 1_500;
