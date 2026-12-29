import {
  BOM_COST_LINES_MAX,
  BOM_KEY_MAX,
  BOM_MAKE_MAX,
  type DesignLosses,
  MONTHS_PER_YEAR,
} from '@raylinea/domain';
import { z } from 'zod';
import { uuidSchema } from '../common';
import { bomLineNameSchema } from './bom';
import { bomQuantitySchema } from './bom-rates';
import { storedName } from './roof';
import { siteSeenSchema, studioSiteSchema } from './site';
import { designMountSchema } from './vocabulary';
import { siteWeatherSchema } from './weather';

/*
 * A design as it was when a paper or a proposal of it was made, or when it was signed or sent back. The device
 * sends what it counted, as its screen shows it; the server takes the drawing and the site from its own rows, and keeps them together. It is never changed, so
 * every shape here is read for good: a field added later is optional, and no limit is lowered later.
 */

/** A line as the design counts it (domain's `BomLine`), before any change of a person: those are in the drawing. */
const countedLineSchema = z.object({
  group: storedName,
  key: z.string().min(1).max(BOM_KEY_MAX),
  part: z.string().min(1).max(BOM_KEY_MAX),
  name: bomLineNameSchema,
  make: z.string().max(BOM_MAKE_MAX).nullable(),
  item: uuidSchema.nullable(),
  spec: z.object({ kind: storedName }).passthrough().nullable(),
  qty: bomQuantitySchema,
  wastage: bomQuantitySchema,
  order: bomQuantitySchema,
  unit: storedName,
});

const kwh = z.number().int().nonnegative();
/** More than any release takes off: a list past it is no list of losses. */
const LOSSES_MAX = 40;

/** One loss of the year. */
export const designLossSchema = z.object({
  name: storedName,
  /** Below 0 where a cold place adds to the year. */
  kwh: z.number().int(),
  /** Of what was left before it. */
  percent: z.number().max(100),
});

/** From what a year starts at to what the design gives. */
export const designLossesSchema = z.object({
  startKwh: kwh,
  /** It starts at the sun on the panels; else at what they give with no losses. */
  fromSun: z.boolean(),
  /** The years of weather behind it; `null` where the source does not say them. */
  years: z.object({ from: z.number().int(), to: z.number().int() }).nullable(),
  /** In the order they are taken off. */
  lines: z.array(designLossSchema).max(LOSSES_MAX),
}) satisfies z.ZodType<DesignLosses, z.ZodTypeDef, unknown>;

/** What a design makes in a year. */
export const designYearSchema = z
  .object({
    kwh,
    /** January first; `null` where only the year of the place is known. */
    months: z.array(kwh).length(MONTHS_PER_YEAR).nullable(),
    /**
     * How much less it makes each year than in the year before, in percent; an app of before does not say it.
     * Its limit is no catalog's: a version is read for good.
     */
    yearlyFallPercent: z.number().min(0).max(100).optional(),
    /** Where the sun's energy goes; absent where the year before its losses is not known, and from an app of before. */
    losses: designLossesSchema.optional(),
  })
  .refine(
    ({ kwh: year, months }) => months === null || months.reduce((sum, m) => sum + m, 0) === year,
    { message: 'The months add up to the year.', path: ['months'] },
  )
  .refine(
    ({ kwh: year, losses }) =>
      losses === undefined ||
      losses.lines.reduce((left, line) => left - line.kwh, losses.startKwh) === year,
    { message: 'The losses lead from the start to the year.', path: ['losses'] },
  )
  .refine(({ losses }) => losses === undefined || losses.fromSun || losses.years === null, {
    message: 'Years of weather are of a list that starts at the sun.',
    path: ['losses', 'years'],
  });

/** What a device counted from a design. */
export const designCountSchema = z.object({
  /** What it makes in a year; `null` where the sun of the place is not known. */
  energy: designYearSchema.nullable(),
  lines: z.array(countedLineSchema).max(BOM_COST_LINES_MAX),
  /** What the design has and no line counts. */
  left: z
    .array(z.object({ kind: storedName, count: z.number().int().nonnegative() }))
    .max(BOM_COST_LINES_MAX),
});
export type DesignCount = z.infer<typeof designCountSchema>;

/** The design that a person looked at as they pressed: its save and its site, and what it counts. */
export const designLookedAt = {
  version: z.number().int().positive(),
  /** A supply or a place changed meanwhile makes no new save: it is told apart by itself. */
  site: siteSeenSchema,
  counted: designCountSchema,
};

/** The number of the shape below: a version of an older one is not used again for a new paper. */
export const DESIGN_VERSION_SHAPE = 1;

/** What a version keeps beside its drawing. */
export const designVersionFactsSchema = z.object({
  shape: z.number().int().positive(),
  /** The market pack it was counted under. */
  packVersion: z.string(),
  site: studioSiteSchema.extend({ mount: designMountSchema }),
  weather: siteWeatherSchema,
  count: designCountSchema,
});
export type DesignVersionFacts = z.infer<typeof designVersionFactsSchema>;
