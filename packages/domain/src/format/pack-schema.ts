import { z } from 'zod';
import { oneOf, packLabel, packMarketCode, packWhole } from '../market/stored-values';
import { isUiLanguage } from './languages';
import { DAY_FIRST, type FormatPack, MEASUREMENT_SYSTEMS, type PhoneFormats } from './pack';

/** What a pack stored before a number could have several lengths leaves out follows from its one length. */
const phoneFormats: z.ZodType<PhoneFormats, z.ZodTypeDef, unknown> = z
  .object({
    dialCode: z.string(),
    nsnGroups: z.array(packWhole),
    nsnMarks: z.array(z.string()).default([]),
    nsnLength: packWhole,
    nsnMin: packWhole.optional(),
    nsnMax: packWhole.optional(),
    pattern: z.string().nullable().default(null),
    mobile: z.string().nullable().default(null),
    areaCode: z.string().nullable().default(null),
    trunkPrefix: z.string().default(''),
    placeholder: z.string().default(''),
  })
  .transform(({ nsnMin, nsnMax, ...phone }) => ({
    ...phone,
    nsnMin: nsnMin ?? phone.nsnLength,
    nsnMax: nsnMax ?? phone.nsnLength,
  }));

/** `pack.formats` as a row stores it, validated whole and re-minted. */
export const FORMAT_PACK_SCHEMA: z.ZodType<FormatPack, z.ZodTypeDef, unknown> = z.object({
  id: packMarketCode,
  isGeneral: z.boolean().default(false),
  name: packLabel,
  locale: z.string(),
  languages: z
    .array(z.string())
    .default([])
    .transform((codes) => codes.filter(isUiLanguage)),
  datePatterns: z
    .object({
      full: z.string(),
      dayMonth: z.string(),
      monthYear: z.string(),
      long: z.string().default(DAY_FIRST.long),
    })
    .default(DAY_FIRST),
  currency: z.string(),
  currencySymbol: z.string().nullable(),
  symbolPosition: z.enum(['before', 'after']),
  currencyFractionDigits: packWhole,
  minorUnitDigits: packWhole,
  compactSteps: z.array(z.object({ from: packWhole, divisor: packWhole, suffix: z.string() })),
  clock: z.enum(['24h', '12h']),
  timeZone: z.string(),
  timeZones: z.array(z.string()).default([]),
  firstDayOfWeek: oneOf([1, 2, 3, 4, 5, 6, 7]),
  taxIdLabel: z.string(),
  phone: phoneFormats,
  measurementSystem: z.enum(MEASUREMENT_SYSTEMS),
});
