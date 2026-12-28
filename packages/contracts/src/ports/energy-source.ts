import type { BareYear, Coordinate, EnergyDatabase, MonthlyFigures } from '@raylinea/domain';

/**
 * The port the market's energy source of record answers through: one point in,
 * what 1 kWp generates there each month at ZERO system loss out, with the database the answer
 * named. A proposal scales it by its size and applies its efficiency once, so the
 * source is asked once per point and never once per proposal.
 *
 * The v1 adapter is PVGIS, a free public service with no account. It is asked with a fixed
 * timeout, and a source that does not answer in time REJECTS: the caller then fills from the
 * built-in estimate and labels it so — the step never waits on a third party.
 *
 * Its second question is what one plane of panels makes there in a year, so the studio
 * can say what a tilt and a direction cost a design; the best plane's answer is the year a design starts from.
 */
export interface EnergyAnswer {
  readonly database: EnergyDatabase;
  /** Twelve months, January first: kWh for 1 kWp at zero loss. */
  readonly yieldPerKwp: readonly number[];
}

/**
 * The plane asked of: the point's own best tilt, facing the equator, or a tilt from level and the
 * compass direction it looks to.
 */
export type EnergyPlane = 'best' | { readonly tiltDeg: number; readonly facingDeg: number };

export interface PlaneAnswer {
  readonly database: EnergyDatabase;
  /** The plane answered of: the one asked, or the best one, facing the equator at the source's tilt. */
  readonly tiltDeg: number;
  readonly facingDeg: number;
  /** A year, for 1 kWp at zero loss and with no far hills: the studio counts the site's own. */
  readonly kwhPerKwp: number;
  /** Twelve months of that year, January first; `null` where the source did not say them. */
  readonly monthsPerKwp: MonthlyFigures | null;
  /** How the source came to it; `null` where it did not say. */
  readonly parts: BareYear['parts'];
}

export interface EnergySourceOfRecord {
  /** Rejects when the source does not answer in time, refuses the point, or answers what cannot be read. */
  monthlyYield(point: Coordinate): Promise<EnergyAnswer>;
  /**
   * `null` where the source holds nothing for the point (at sea, at a pole): asking again brings
   * nothing. Rejects when it does not answer in time, or answers what cannot be read.
   */
  planeYield(point: Coordinate, plane: EnergyPlane): Promise<PlaneAnswer | null>;
}

/** A `symbol` on purpose: a string DI token collides silently across modules. */
export const ENERGY_SOURCE_OF_RECORD = Symbol.for('raylinea.EnergySourceOfRecord');
