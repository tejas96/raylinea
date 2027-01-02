import { z } from 'zod';
import { orStart, packLabel, packWhole } from '../market/stored-values';
import { type CompanyPack, NO_COMPANY_RULES } from './pack';

/** `pack.company` as a row stores it, validated whole. */
export const COMPANY_PACK_SCHEMA: z.ZodType<CompanyPack, z.ZodTypeDef, unknown> = orStart(
  NO_COMPANY_RULES,
  z.object({
    mayChooseMoneyYear: z.boolean(),
    keepTimes: z.array(
      z.object({ record: z.string(), name: packLabel, months: packWhole, law: z.string() }),
    ),
    withdrawal: z
      .object({
        days: packWhole,
        counts: z.enum(['days', 'businessDays']),
        byRegion: z.record(packWhole),
        law: z.string(),
      })
      .nullable(),
    invoiceNumber: z.object({ maxLength: packWhole, pattern: z.string() }).nullable(),
    numberLetters: z.record(z.string()).default({}),
    logTime: z
      .object({
        months: packWhole,
        from: z.enum(['event', 'calendarYear', 'moneyYear']),
        delayMonths: packWhole,
        said: packLabel,
        law: z.string(),
      })
      .default(NO_COMPANY_RULES.logTime),
  }),
);
