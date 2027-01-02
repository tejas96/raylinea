import { z } from 'zod';
import { checkRule } from '../identity/number-schema';
import { minted, orStart, packLabel } from '../market/stored-values';
import { minorUnits } from '../money/minor-units';
import { NO_PAYMENTS, PAY_CODES, type PaymentsPack } from './pack';

const amount = minted(z.number(), minorUnits).nullable();

/** `pack.payments` as a row stores it, validated whole. */
export const PAYMENTS_PACK_SCHEMA: z.ZodType<PaymentsPack, z.ZodTypeDef, unknown> = orStart(
  NO_PAYMENTS,
  z.object({
    ways: z.array(
      z.object({
        id: z.string(),
        name: packLabel,
        notes: z.array(z.string()),
        least: amount,
      }),
    ),
    financing: z
      .array(z.object({ id: z.string(), name: packLabel, hasLender: z.boolean() }))
      .default([]),
    payCode: z.enum(PAY_CODES).nullable(),
    accountFields: z.array(
      z.object({
        name: z.string(),
        label: packLabel,
        example: z.string(),
        isRequired: z.boolean(),
        isHidden: z.boolean(),
        keepsCase: z.boolean().default(false),
        pattern: z.string().nullable(),
        format: packLabel.nullable(),
        check: checkRule,
      }),
    ),
    cash: z.object({ most: amount, since: z.string().nullable(), toldAbove: amount }),
    surcharge: z.enum(['allowed', 'forbidden', 'byRegion']),
  }),
);
