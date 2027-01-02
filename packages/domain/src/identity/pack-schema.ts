import { z } from 'zod';
import { orStart, packLabel } from '../market/stored-values';
import { checkRule, officialNumber, registrationKind } from './number-schema';
import {
  type IdentityPack,
  KEPT_COPIES,
  KEPT_NUMBERS,
  NO_IDENTITY,
  NO_INCENTIVE_CHECKS,
} from './pack';

/** `pack.identity` as a row stores it, validated whole. */
export const IDENTITY_PACK_SCHEMA: z.ZodType<IdentityPack, z.ZodTypeDef, unknown> = orStart(
  NO_IDENTITY,
  z.object({
    companyNumbers: z.array(officialNumber),
    registrations: z.array(registrationKind).default([]),
    personalPapers: z.array(
      z.object({
        type: z.string(),
        name: packLabel,
        isUsual: z.boolean(),
        keptNumber: z.enum(KEPT_NUMBERS),
        keptCopy: z.enum(KEPT_COPIES),
        pattern: z.string().nullable(),
        check: checkRule,
      }),
    ),
    incentiveChecks: z
      .object({ samePapers: z.array(z.string()), asksAccountLink: z.boolean() })
      .default({ ...NO_INCENTIVE_CHECKS, samePapers: [] }),
  }),
);
