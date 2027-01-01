import { z } from 'zod';
import { oneOf, packLabel, packMarketCode, packWhole } from '../market/stored-values';
import { DAY_FIRST, type FormatPack, MEASUREMENT_SYSTEMS } from './pack';

/** `pack.formats` as a row stores it, validated whole and re-minted. */
export const FORMAT_PACK_SCHEMA: z.ZodType<FormatPack, z.ZodTypeDef, unknown> = z.object({
  id: packMarketCode,
  name: packLabel,
  locale: z.string(),
  datePatterns: z
    .object({ full: z.string(), dayMonth: z.string(), monthYear: z.string() })
    .default(DAY_FIRST),
  currency: z.string(),
  currencySymbol: z.string().nullable(),
  symbolPosition: z.enum(['before', 'after']),
  currencyFractionDigits: packWhole,
  minorUnitDigits: packWhole,
  compactSteps: z.array(z.object({ from: packWhole, divisor: packWhole, suffix: z.string() })),
  clock: z.enum(['24h', '12h']),
  timeZone: z.string(),
  firstDayOfWeek: oneOf([1, 2, 3, 4, 5, 6, 7]),
  taxIdLabel: z.string(),
  phone: z.object({ dialCode: z.string(), nsnGroups: z.array(packWhole), nsnLength: packWhole }),
  measurementSystem: z.enum(MEASUREMENT_SYSTEMS),
});
