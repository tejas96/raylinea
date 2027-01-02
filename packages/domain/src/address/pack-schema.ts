import { z } from 'zod';
import { orStart, packLabel } from '../market/stored-values';
import { type AddressPack, NO_ADDRESS_FORM } from './pack';

/** `pack.address` as a row stores it, validated whole. */
export const ADDRESS_PACK_SCHEMA: z.ZodType<AddressPack, z.ZodTypeDef, unknown> = orStart(
  NO_ADDRESS_FORM,
  z.object({
    parts: z.array(
      z.object({
        name: z.string(),
        label: packLabel,
        example: z.string(),
        isRequired: z.boolean(),
        isAsked: z.boolean(),
        kind: z.enum(['text', 'region']),
        isDigits: z.boolean(),
        pattern: z.string().nullable(),
        format: packLabel.nullable(),
      }),
    ),
    printed: z.array(z.string()),
    regions: z.array(
      z.object({
        code: z.string(),
        name: z.string(),
        officeCode: z.string().nullable(),
        timeZone: z.string().nullable().default(null),
      }),
    ),
    hasRegionWords: z.boolean().default(false),
    languageByRegion: z.record(z.string()).default({}),
  }),
);
