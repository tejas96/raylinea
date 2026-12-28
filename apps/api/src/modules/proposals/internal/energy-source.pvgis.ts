import type {
  EnergyAnswer,
  EnergyPlane,
  EnergySourceOfRecord,
  PlaneAnswer,
} from '@raylinea/contracts';
import {
  type Coordinate,
  ENERGY_DATABASES,
  type EnergyDatabase,
  equatorBearing,
  type MonthlyFigures,
} from '@raylinea/domain';
import { z } from 'zod';

/**
 * PVGIS, the energy source of record: the European Commission's free
 * public service, asked with no account and no key. One point in; what 1 kWp of crystalline
 * silicon generates there each month, facing the equator at the optimal tilt, at ZERO system loss —
 * step 4's efficiency is applied once, by domain, so losses are never taken twice. Its second
 * question is what one plane of panels makes there in a year, and how it came to that.
 *
 * A fixed timeout and no retry: a source that does not answer in time is not waited for, and the
 * step fills from the built-in estimate with its own label.
 */
const ENDPOINT = 'https://re.jrc.ec.europa.eu/api/v5_3/PVcalc';

/** A person is waiting on step 4: past this the built-in estimate fills it. */
const ANSWER_TIMEOUT_MS = 6_000;

const metSchema = z.object({ radiation_db: z.string() });
const monthSchema = z.object({ month: z.number().int(), E_m: z.number().nonnegative() });

const answerSchema = z.object({
  inputs: z.object({ meteo_data: metSchema }),
  outputs: z.object({ monthly: z.object({ fixed: z.array(monthSchema) }) }),
});

/** A figure beside the year's own: PVGIS leaves one out, or writes `?(0)`, where it cannot tell. */
const told = z.number().finite().nullable().catch(null);

const planeSchema = z.object({
  inputs: z.object({
    meteo_data: metSchema.extend({ year_min: told, year_max: told }),
    mounting_system: z.object({
      fixed: z.object({ slope: z.object({ value: z.number() }) }),
    }),
  }),
  outputs: z.object({
    monthly: z
      .object({ fixed: z.array(monthSchema) })
      .nullable()
      .catch(null),
    totals: z.object({
      fixed: z.object({
        E_y: z.number().nonnegative(),
        /** The sun on a square metre of the plane, a year. */
        'H(i)_y': told,
        /** What the angle of the light changes of it, in percent: a loss is under 0. */
        l_aoi: told,
        /** How far one year stands from the next. */
        SD_y: told,
      }),
    }),
  }),
});
type PlaneRead = z.output<typeof planeSchema>;

const MONTHS = 12;

/** The figures of twelve months, January first; `null` where they are not twelve. */
function monthsOf(fixed: readonly z.infer<typeof monthSchema>[]): MonthlyFigures | null {
  if (fixed.length !== MONTHS) return null;
  return [...fixed].sort((a, b) => a.month - b.month).map(({ E_m }) => E_m);
}

/** How PVGIS came to a plane's year; `null` where it does not say the sun, or the angle. */
function partsOf({ inputs, outputs }: PlaneRead): PlaneAnswer['parts'] {
  const { 'H(i)_y': sunKwhM2, l_aoi: angle, SD_y: spreadKwh } = outputs.totals.fixed;
  if (sunKwhM2 === null || sunKwhM2 <= 0 || angle === null) return null;
  const { year_min: from, year_max: to } = inputs.meteo_data;
  return {
    sunKwhM2,
    anglePercent: -angle,
    spreadKwh,
    years: from === null || to === null ? null : { from, to },
  };
}

/** `PVGIS-ERA5` names the database `ERA5`; one this product does not know is no answer it can label. */
function databaseOf(named: string): EnergyDatabase {
  const database = ENERGY_DATABASES.find((known) => named.toUpperCase().endsWith(known));
  if (database === undefined)
    throw new Error(`PVGIS answered from a database unknown here: ${named}`);
  return database;
}

const SOUTH_DEG = 180;
/** A compass direction as PVGIS reads one: from south, west positive. */
const aspectOf = (facingDeg: number) => String(facingDeg - SOUTH_DEG);

/**
 * The optimal tilt facing the equator. The direction is always named: left to itself PVGIS answers
 * south below the equator too, and its own search for both angles cannot be trusted there (Sydney
 * gets a tilt of −1°, where 34° to the north makes 16 % more).
 */
const bestTowardEquator = (point: Coordinate) => ({
  optimalinclination: '1',
  aspect: aspectOf(equatorBearing(point.latitude)),
});

/** PVGIS refuses a point with no data: at sea, at a pole, on the date line. */
const NO_DATA_THERE = 400;

/**
 * What 1 kWp at zero loss makes at a point, as `mounting` stands; `null` where PVGIS holds nothing
 * for the point, and any other refusal rejects.
 */
async function askedOf<T>(
  point: Coordinate,
  mounting: Record<string, string>,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<T | null> {
  const query = new URLSearchParams({
    lat: String(point.latitude),
    lon: String(point.longitude),
    peakpower: '1',
    loss: '0',
    ...mounting,
    outputformat: 'json',
  });
  // biome-ignore lint/style/noRestrictedGlobals: the ban is on calling OUR wire, which is packages/data's; this is an outbound call to a public service and no typed client exists for it
  const response = await fetch(`${ENDPOINT}?${query.toString()}`, {
    signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS),
  });
  if (response.status === NO_DATA_THERE) return null;
  if (!response.ok) throw new Error(`PVGIS answered ${response.status}`);
  return schema.parse(await response.json());
}

export class PvgisEnergySource implements EnergySourceOfRecord {
  async monthlyYield(point: Coordinate): Promise<EnergyAnswer> {
    const answer = await askedOf(point, bestTowardEquator(point), answerSchema);
    if (answer === null) throw new Error('PVGIS holds nothing for the point');
    const { fixed } = answer.outputs.monthly;
    const yieldPerKwp = monthsOf(fixed);
    if (yieldPerKwp === null) throw new Error(`PVGIS answered ${fixed.length} months`);
    return { database: databaseOf(answer.inputs.meteo_data.radiation_db), yieldPerKwp };
  }

  async planeYield(point: Coordinate, plane: EnergyPlane): Promise<PlaneAnswer | null> {
    const mounting =
      plane === 'best'
        ? bestTowardEquator(point)
        : { angle: String(plane.tiltDeg), aspect: aspectOf(plane.facingDeg) };
    const answer = await askedOf(point, { ...mounting, usehorizon: '0' }, planeSchema);
    if (answer === null) return null;
    return {
      database: databaseOf(answer.inputs.meteo_data.radiation_db),
      ...(plane === 'best'
        ? {
            tiltDeg: Math.max(0, Math.round(answer.inputs.mounting_system.fixed.slope.value)),
            facingDeg: equatorBearing(point.latitude),
          }
        : { tiltDeg: plane.tiltDeg, facingDeg: plane.facingDeg }),
      kwhPerKwp: answer.outputs.totals.fixed.E_y,
      monthsPerKwp: monthsOf(answer.outputs.monthly?.fixed ?? []),
      parts: partsOf(answer),
    };
  }
}
