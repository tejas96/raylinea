import { type BareYear, MONTHS_PER_YEAR } from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum } from '../common';

/** Where the year's figure came from: the energy source of record, or the market's built-in table. */
const SUN_YIELD_BASES = ['source', 'built_in'] as const;

const kwh = z.number().nonnegative();
const percent = z.number().min(-100).max(100);
/** A tilt from level, and the compass direction the panel's face looks to, clockwise from north. */
const tilt = z.number().min(0).max(90);
const facing = z.number().min(0).lt(360);

/**
 * The year of 1 kWp on the best plane of the place, before every loss: a design's own losses are taken off
 * it one by one, on the device. With no far hills where the pin's own plane is kept, else the district's.
 */
const bareSchema = z.object({
  kwhPerKwp: kwh,
  basis: extensibleEnum(SUN_YIELD_BASES),
  /** How the source came to it; `null` where it did not say, for a plane kept before they were, and for any figure of the district. */
  parts: z
    .object({
      /** The sun on each square metre of the plane, in kWh a year. */
      sunKwhM2: kwh.positive(),
      /** Lost where the light comes in at an angle. */
      anglePercent: percent,
      /** How far one year stands from the next: one standard deviation, in kWh. */
      spreadKwh: kwh.nullable(),
      /** The years of weather it read. */
      years: z.object({ from: z.number().int(), to: z.number().int() }).nullable(),
    })
    .nullable(),
}) satisfies z.ZodType<BareYear, z.ZodTypeDef, unknown>;

/**
 * What 1 kWp makes in a year at a design's site. A design's kWh is its kWp × (`bare`, less the design's own
 * losses) × (the yield of its own tilt and direction ÷ the best one's) × the share its shade leaves.
 *
 * `best` and `planes` are read against each other alone: both are at zero system loss and with no
 * far hills, because the studio counts the site's own hills in its shade. The best one faces the
 * equator at its best tilt, so near the equator another plane may make a little more. They are `null` until every
 * plane of the place is kept; `asking` says whether the rest are being asked now.
 */
export const sunYieldSchema = z.object({
  /**
   * kWh a year, after the proposal's own losses, at the best tilt and direction: the proposal's
   * figure for the lead's district, else the best plane's at the pin. `null` where neither is known. A
   * release of before `bare` counts a design with it.
   */
  kwhPerKwp: kwh.nullable(),
  basis: extensibleEnum(SUN_YIELD_BASES).nullable(),
  /** `null` where neither is known; not there from a server of before it. */
  bare: bareSchema.nullable().optional(),
  best: z.object({ tiltDeg: tilt, facingDeg: facing, kwhPerKwp: kwh }).nullable(),
  /** One row for each tilt, one figure in it for each direction. A level plane has one for all. */
  planes: z
    .object({
      tiltsDeg: z.array(tilt),
      facingsDeg: z.array(facing),
      kwhPerKwp: z.array(z.array(kwh)),
    })
    .nullable(),
  /**
   * The year of 1 kWp in its twelve months, January first, before losses: read against each other alone.
   * The best plane's own where they are kept, else the district's. `null` where only the year is known; not
   * there from a server of before it.
   */
  months: z.array(kwh).length(MONTHS_PER_YEAR).nullable().optional(),
  asking: z.boolean(),
});
export type SunYieldWire = z.infer<typeof sunYieldSchema>;
