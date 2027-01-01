import type { Coordinate } from '@raylinea/domain';
import { z } from 'zod';
import type { FarHorizonPoint, FarHorizonSource } from './site-surrounds';

const PVGIS = 'https://re.jrc.ec.europa.eu/api/v5_3';
/** As the energy source's: PVGIS answers in about a second; past this there is no far line. */
const TIMEOUT_MS = 6_000;
const BAD_REQUEST = 400;
/** Four decimals of a degree, about 10 m: finer than PVGIS's 90 m terrain. */
const DEGREE_DIGITS = 4;

const answerSchema = z.object({
  outputs: z.object({
    horizon_profile: z.array(z.object({ A: z.number(), H_hor: z.number() })),
  }),
});

/** `MRcalc` with the sky's split: each month's light on a level roof and its sky share, `Kd`. */
const monthsSchema = z.object({
  outputs: z.object({
    monthly: z.array(
      z.object({ 'H(h)_m': z.number().nonnegative(), Kd: z.number().min(0).max(1) }),
    ),
  }),
});
/** The sky's share is kept to a thousandth. */
const SHARE_DIGITS = 1000;

/**
 * One PVGIS tool's answer at a point, read by its shape; `null` where PVGIS refuses the point as
 * over the sea (a 400 that says so); any other refusal rejects.
 */
async function askedOf<T>(
  tool: string,
  point: Coordinate,
  more: Record<string, string>,
  schema: z.ZodType<T>,
): Promise<T | null> {
  const query = new URLSearchParams({
    lat: point.latitude.toFixed(DEGREE_DIGITS),
    lon: point.longitude.toFixed(DEGREE_DIGITS),
    outputformat: 'json',
    ...more,
  });
  // biome-ignore lint/style/noRestrictedGlobals: an outbound call to PVGIS, not our wire; no typed client exists for it
  const answer = await fetch(`${PVGIS}/${tool}?${query}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (answer.status === BAD_REQUEST) {
    const body = (await answer.json().catch(() => ({}))) as { message?: string };
    if (body.message?.toLowerCase().includes('sea') === true) return null;
  }
  if (!answer.ok) throw new Error(`PVGIS ${tool} answered ${answer.status}`);
  return schema.parse(await answer.json());
}

/**
 * The far hills round a site from PVGIS's `printhorizon`, and the sky's share of a level roof's
 * light from its `MRcalc` (the EU's Joint Research Centre; free, no key, worldwide), the same
 * service the energy figures come from (§1). A point over the sea is refused with a 400 that says
 * so; any other refusal rejects.
 */
export class PvgisFarHorizon implements FarHorizonSource {
  async horizonAt(point: Coordinate): Promise<readonly FarHorizonPoint[] | null> {
    const read = await askedOf('printhorizon', point, {}, answerSchema);
    if (read === null) return null;
    return read.outputs.horizon_profile.map((point) => ({
      bearingFromSouthDeg: point.A,
      elevationDeg: point.H_hor,
    }));
  }

  /**
   * The sky's share of a level roof's yearly light: each month's light on a level roof (`H(h)_m`)
   * weighed by its sky share (`Kd`), over all of them, every year PVGIS holds.
   */
  async skyShareAt(point: Coordinate): Promise<number | null> {
    const read = await askedOf('MRcalc', point, { horirrad: '1', d2g: '1' }, monthsSchema);
    if (read === null) return null;
    let all = 0;
    let sky = 0;
    for (const month of read.outputs.monthly) {
      all += month['H(h)_m'];
      sky += month['H(h)_m'] * month.Kd;
    }
    return all === 0 ? null : Math.round((sky / all) * SHARE_DIGITS) / SHARE_DIGITS;
  }
}
