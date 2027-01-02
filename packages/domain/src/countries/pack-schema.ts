import { z } from 'zod';
import { DATE_FORMS } from '../format/date-forms';
import { MEASUREMENT_SYSTEMS } from '../format/pack';
import { oneOf, orStart, packWhole } from '../market/stored-values';
import { type CountriesPack, NO_COUNTRIES } from './pack';

/** `pack.countries` as a row stores it, validated whole. */
export const COUNTRIES_PACK_SCHEMA: z.ZodType<CountriesPack, z.ZodTypeDef, unknown> = orStart(
  NO_COUNTRIES,
  z.object({
    countries: z.array(
      z.object({
        code: z.string().regex(/^[A-Z]{2}$/),
        currency: z.string().regex(/^[A-Z]{3}$/),
        currencySymbol: z.string().min(1),
        symbolPosition: z.enum(['before', 'after']),
        locale: z.string(),
        dialCode: z.string().regex(/^\+\d{1,3}$/),
        trunkPrefix: z.string().regex(/^\d*$/),
        nsnLength: packWhole,
        nsnMin: packWhole,
        nsnMax: packWhole,
        firstDayOfWeek: oneOf([1, 2, 3, 4, 5, 6, 7]),
        clock: z.enum(['24h', '12h']),
        dateForm: z.enum(DATE_FORMS),
        measurementSystem: z.enum(MEASUREMENT_SYSTEMS),
        timeZones: z.array(z.string()).min(1),
      }),
    ),
    currencies: z.record(z.string(), packWhole),
  }),
);
