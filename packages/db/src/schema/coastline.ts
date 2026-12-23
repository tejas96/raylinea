import { COAST_LEVELS } from '@raylinea/domain';
import { sql } from 'drizzle-orm';
import { check, integer, jsonb, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

/**
 * OpenStreetMap's coastline, cut into cells at its two levels (`COAST_LEVELS`): how far the sea is from a pin is read
 * from the cells round it, with no map database. Loaded by the `coastlineLoaded` workflow.
 *
 * `lines` holds the pieces of coast that cross the cell, each as an encoded polyline (five decimals),
 * the envelope the api decodes; a piece that crosses two cells is kept in both.
 *
 * GLOBAL reference data, as `energy_plane_yield`: every company reads it; only the server's own load
 * writes it, on the admin path.
 */
export const coastline = pgTable(
  'coastline',
  {
    level: text('level', { enum: COAST_LEVELS }).notNull(),
    /** The cell, numbered by the api's cell rule for its level. */
    cell: integer('cell').notNull(),
    lines: jsonb('lines').$type<readonly string[]>().notNull(),
  },
  (table) => [
    primaryKey({ name: 'coastline_pkey', columns: [table.level, table.cell] }),
    check(
      'coastline_level_known',
      sql`${table.level} in (${sql.raw(COAST_LEVELS.map((level) => `'${level}'`).join(', '))})`,
    ),
  ],
);
