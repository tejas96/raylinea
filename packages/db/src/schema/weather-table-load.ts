import { sql } from 'drizzle-orm';
import { check, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/** The studio's weather tables a load fills whole. */
export const WEATHER_TABLES = ['storm_point', 'coastline'] as const;
export type WeatherTable = (typeof WEATHER_TABLES)[number];

/**
 * When each of the studio's weather tables was last loaded: a fact read from one is
 * "as of" that day. Written in the load's own transaction, so a table and its day never disagree.
 *
 * GLOBAL reference data, as the tables it dates: every company reads it; only the server's own load
 * writes it, on the admin path.
 */
export const weatherTableLoad = pgTable(
  'weather_table_load',
  {
    tableName: text('table_name', { enum: WEATHER_TABLES }).primaryKey(),
    loadedAt: timestamp('loaded_at', { withTimezone: true, mode: 'date' }).notNull(),
  },
  (table) => [
    check(
      'weather_table_load_known',
      sql`${table.tableName} in (${sql.raw(WEATHER_TABLES.map((name) => `'${name}'`).join(', '))})`,
    ),
  ],
);
