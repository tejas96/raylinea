import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

/**
 * One point of a cyclone's track, as IBTrACS gives it: every basin since 1980, loaded
 * by the `stormsLoaded` workflow and refreshed weekly. The studio reads the points round a pin by
 * their one-degree cells, out to twice the cyclones' reach so a stretch of track that passes near has
 * both its ends, so no map database is needed.
 *
 * `windKt` is the responsible agency's own wind where it gave one, else the United States' (`agency`
 * says whose), in knots as the file has it; `null` where neither did.
 *
 * GLOBAL reference data, as `energy_plane_yield`: every company reads it; only the server's own load
 * writes it, on the admin path.
 */
export const stormPoint = pgTable(
  'storm_point',
  {
    /** IBTrACS's own id of the storm (`SID`), the same in every one of its files. */
    stormId: text('storm_id').notNull(),
    /** `null` for a storm the agencies never named. */
    name: text('name'),
    at: timestamp('at', { withTimezone: true, mode: 'date' }).notNull(),
    latitude: real('latitude').notNull(),
    longitude: real('longitude').notNull(),
    windKt: smallint('wind_kt'),
    agency: text('agency'),
    basin: text('basin').notNull(),
    /** The one-degree cell the point lies in, numbered by the api's cell rule. */
    cell: integer('cell').notNull(),
  },
  (table) => [
    primaryKey({ name: 'storm_point_pkey', columns: [table.stormId, table.at] }),
    index('storm_point_cell_idx').on(table.cell),
    check(
      'storm_point_on_earth',
      sql`${table.latitude} between -90 and 90 and ${table.longitude} between -180 and 180`,
    ),
  ],
);
