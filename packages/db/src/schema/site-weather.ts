import { sql } from 'drizzle-orm';
import { check, jsonb, numeric, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * What an outside weather source answered for a place (`T-M05-005`): NASA POWER's wind rose, the
 * stations of NOAA and Meteostat near it, USGS's past quakes, NOAA's far stations and the Copernicus
 * heights (`T-M05-006`). A place is the pin rounded to a tenth
 * of a degree (about 11 km), the only point that leaves us, so the exact pin is never kept here: each
 * distance is measured from it at the view. Kept a year, then asked again.
 *
 * `value` is our own short form of what the source answered, parsed by the api that reads it: a wind
 * rose, a list of stations or of quakes, empty where the source holds none near, or a grid of heights.
 *
 * GLOBAL reference data, as `energy_plane_yield`: a place on the map belongs to no company and holds
 * nothing of one. Every company reads it; only the server's own fill writes it, on the admin path.
 */
export const siteWeather = pgTable(
  'site_weather',
  {
    latitude: numeric('latitude', { precision: 4, scale: 1, mode: 'number' }).notNull(),
    longitude: numeric('longitude', { precision: 4, scale: 1, mode: 'number' }).notNull(),
    /** Who answered: `nasa_power`, `noaa`, `meteostat`, `usgs`, `noaa_far`, `copernicus`. */
    source: text('source').notNull(),
    /** What the answer holds: `wind_rose`, `stations`, `quakes`, `far_air`, `heights`. */
    fact: text('fact').notNull(),
    value: jsonb('value').$type<unknown>(),
    askedAt: timestamp('asked_at', { withTimezone: true, mode: 'date' }).notNull(),
  },
  (table) => [
    primaryKey({
      name: 'site_weather_pkey',
      columns: [table.latitude, table.longitude, table.source, table.fact],
    }),
    check(
      'site_weather_place_on_earth',
      sql`${table.latitude} between -90 and 90 and ${table.longitude} between -180 and 180`,
    ),
  ],
);
