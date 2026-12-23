import { ENERGY_DATABASES, type MonthlyFigures } from '@raylinea/domain';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  timestamp,
} from 'drizzle-orm/pg-core';

/** pgEnums hand-mirror domain's tuples (invariant `enum-parity` proves each pair equal). */
export const energyDatabase = pgEnum('energy_database', ENERGY_DATABASES);

/**
 * What the energy source of record answered for one point: kWh a month for
 * 1 kWp at zero loss, with the database the answer named. A proposal scales it by its size and
 * applies its efficiency once, so the source is asked once per point, never once per proposal.
 *
 * GLOBAL reference data: a point on the map belongs to no company and holds nothing of one. Every
 * company reads it; only the server's own fill writes it, on the admin path.
 */
export const energyEstimate = pgTable(
  'energy_estimate',
  {
    latitude: numeric('latitude', { precision: 5, scale: 2, mode: 'number' }).notNull(),
    longitude: numeric('longitude', { precision: 6, scale: 2, mode: 'number' }).notNull(),
    database: energyDatabase('database').notNull(),
    yieldPerKwp: jsonb('yield_per_kwp').$type<MonthlyFigures>().notNull(),
    askedAt: timestamp('asked_at', { withTimezone: true, mode: 'date' }).notNull(),
  },
  (table) => [
    primaryKey({
      name: 'energy_estimate_pkey',
      columns: [table.latitude, table.longitude, table.database],
    }),
    check(
      'energy_estimate_point_on_earth',
      sql`${table.latitude} between -90 and 90 and ${table.longitude} between -180 and 180`,
    ),
    check('energy_estimate_twelve_months', sql`jsonb_array_length(${table.yieldPerKwp}) = 12`),
  ],
);

/**
 * What the energy source of record answered for one plane at one point: the kWh a year
 * 1 kWp makes at that tilt and direction, at zero loss and with no far hills. `best` marks the point's
 * best plane: it faces the equator, at the tilt the source picked.
 * The studio reads a design's panels against them, so each plane is asked once per point.
 *
 * GLOBAL reference data, as `energy_estimate`: every company reads it; only the server's own fill
 * writes it, on the admin path.
 */
export const energyPlaneYield = pgTable(
  'energy_plane_yield',
  {
    latitude: numeric('latitude', { precision: 5, scale: 2, mode: 'number' }).notNull(),
    longitude: numeric('longitude', { precision: 6, scale: 2, mode: 'number' }).notNull(),
    database: energyDatabase('database').notNull(),
    best: boolean('best').notNull(),
    tiltDeg: smallint('tilt_deg').notNull(),
    /** The compass direction the plane looks to, clockwise from north; a level plane is kept at 0. */
    facingDeg: smallint('facing_deg').notNull(),
    kwhPerKwp: numeric('kwh_per_kwp', { precision: 7, scale: 2, mode: 'number' }).notNull(),
    askedAt: timestamp('asked_at', { withTimezone: true, mode: 'date' }).notNull(),
  },
  (table) => [
    primaryKey({
      name: 'energy_plane_yield_pkey',
      columns: [
        table.latitude,
        table.longitude,
        table.database,
        table.best,
        table.tiltDeg,
        table.facingDeg,
      ],
    }),
    check(
      'energy_plane_yield_point_on_earth',
      sql`${table.latitude} between -90 and 90 and ${table.longitude} between -180 and 180`,
    ),
    check(
      'energy_plane_yield_plane_in_range',
      sql`${table.tiltDeg} between 0 and 90 and ${table.facingDeg} between 0 and 359`,
    ),
    check('energy_plane_yield_not_negative', sql`${table.kwhPerKwp} >= 0`),
  ],
);
