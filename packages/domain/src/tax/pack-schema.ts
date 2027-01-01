import { z } from 'zod';
import { officialNumber } from '../identity/number-schema';
import { minted, oneOf, packLabel, packWhole } from '../market/stored-values';
import { basisPoints } from '../money/basis-points';
import { TAX_STRATEGIES, type TaxPack } from './pack';

const componentShare = z.object({ code: z.string(), parts: packWhole });
const rate = minted(z.number(), basisPoints);
const inForce = { from: z.string(), until: z.string().nullable() };

/** `pack.tax` as a row stores it, validated whole and re-minted. */
export const TAX_PACK_SCHEMA: z.ZodType<TaxPack, z.ZodTypeDef, unknown> = z.object({
  scheme: z.string(),
  strategy: z.enum(TAX_STRATEGIES),
  registrationTypes: z.array(officialNumber),
  placeOfSupply: z.object({
    samePlace: z.array(componentShare),
    differentPlace: z.array(componentShare),
  }),
  rates: z.array(z.object({ id: z.string(), name: packLabel, rate, ...inForce })).default([]),
  mixes: z
    .array(
      z.object({
        id: z.string(),
        ...inForce,
        parts: z.array(z.object({ rateId: z.string(), share: rate })),
      }),
    )
    .default([]),
  byRegion: z
    .array(
      z.object({
        region: z.string(),
        rate: packWhole,
        localAverage: z.number().int(),
        homeSolar: z.enum(['taxed', 'free', 'partlyFree']),
      }),
    )
    .default([]),
  fiscalYearStartMonth: oneOf([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
});
